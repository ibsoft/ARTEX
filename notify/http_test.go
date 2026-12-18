package notify

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
)

// This file covers the HTTP-level error classification of doJSON.
//
// Why it is tested on its own: the channel adapters only deal with the
// business error codes of their platform (DingTalk's errcode, Feishu's code,
// Telegram's ok field), while the **HTTP-level** classification is done
// uniformly by doJSON — two independent lines of defence. Without the second
// one, a relay gateway returning 503 would be treated as a permanent failure
// and abandoned without a retry, while a 403 would be treated as retryable
// and burn three rounds of backoff for nothing.

func replyServer(t *testing.T, status int, body string) *httptest.Server {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(status)
		_, _ = w.Write([]byte(body))
	}))
	t.Cleanup(srv.Close)
	return srv
}

func TestDoJSONClassifiesHTTPStatus(t *testing.T) {
	cases := []struct {
		name      string
		status    int
		permanent bool
	}{
		{"200 success is not an error", 200, false},
		{"429 rate limit is retryable", 429, false},
		{"408 request timeout is retryable", 408, false},
		{"500 server error is retryable", 500, false},
		{"502 gateway error is retryable", 502, false},
		{"503 service unavailable is retryable", 503, false},
		{"400 bad parameters is a permanent failure", 400, true},
		{"401 authentication failure is a permanent failure", 401, true},
		{"403 forbidden is a permanent failure", 403, true},
		{"404 not found is a permanent failure", 404, true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			srv := replyServer(t, tc.status, `{"detail":"upstream says no"}`)
			_, err := doJSON(context.Background(), "GET", srv.URL, nil, nil)
			if tc.status < 300 {
				if err != nil {
					t.Fatalf("a 2xx should not raise an error: %v", err)
				}
				return
			}
			if err == nil {
				t.Fatal("a non-2xx should raise an error")
			}
			if got := IsPermanent(err); got != tc.permanent {
				t.Fatalf("the permanent verdict for HTTP %d is wrong: expected %v, got %v (%v)",
					tc.status, tc.permanent, got, err)
			}
			// The status code has to appear in the error, otherwise the user cannot tell
			// whether they misconfigured something or the peer went down.
			// The assertion uses the number and not Go's English StatusText: the wording
			// of this package is English (consistent with the rest of the project), and
			// the number is the language-independent part that can be asserted stably.
			if !strings.Contains(err.Error(), strconv.Itoa(tc.status)) {
				t.Errorf("the error message should carry the HTTP status code %d, got %v", tc.status, err)
			}
		})
	}
}

// TestDoJSONIncludesResponseSnippet covers snippet: the error description
// returned by the peer has to come back, otherwise the user only knows that
// "it failed" and not why the peer refused.
func TestDoJSONIncludesResponseSnippet(t *testing.T) {
	srv := replyServer(t, 400, `{"error":"invalid webhook token"}`)
	_, err := doJSON(context.Background(), "GET", srv.URL, nil, nil)
	if err == nil {
		t.Fatal("it should raise an error")
	}
	if !strings.Contains(err.Error(), "invalid webhook token") {
		t.Errorf("the error message should carry back the peer description, got %v", err)
	}
}

// TestDoJSONSnippetIsSingleLineAndBounded constrains the shape of snippet:
// it goes into the last_error column and the frontend table as it is, and a
// multi-line or overlong text would break both the layout and the payload.
func TestDoJSONSnippetIsSingleLineAndBounded(t *testing.T) {
	// A response with newlines, tabs and 5000 characters of overlong content.
	long := strings.Repeat("x", 5000)
	srv := replyServer(t, 500, "line1\nline2\r\n\tline3 "+long)
	_, err := doJSON(context.Background(), "GET", srv.URL, nil, nil)
	if err == nil {
		t.Fatal("it should raise an error")
	}
	msg := err.Error()
	if strings.ContainsAny(msg, "\r\n\t") {
		t.Errorf("the error message should be collapsed into one line, got %q", msg)
	}
	// The snippet limit is 200 characters plus a fixed prefix, so the total has
	// to be far smaller than the original response.
	if len(msg) > 400 {
		t.Errorf("the error message is too long (%d bytes), it should have been truncated by snippet: %q", len(msg), msg)
	}
}

// TestDoJSONRejectsOversizedResponse confirms that the read is capped: when
// a misbehaving peer returns an enormous body the whole response must not be
// read into memory (every entry of the delivery history stores a copy of the
// last_error).
func TestDoJSONRejectsOversizedResponse(t *testing.T) {
	huge := strings.Repeat("A", 1<<20) // 1 MiB
	srv := replyServer(t, 400, huge)
	_, err := doJSON(context.Background(), "GET", srv.URL, nil, nil)
	if err == nil {
		t.Fatal("it should raise an error")
	}
	if len(err.Error()) > 400 {
		t.Errorf("an oversized response should have been read with a cap and truncated, the error message is %d bytes long", len(err.Error()))
	}
}
