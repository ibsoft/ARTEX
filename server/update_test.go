package server

import (
	"context"
	"errors"
	"net/http"
	"testing"
	"time"

	"github.com/Autumn-27/artex-insbhrs/selfupdate"
)

// releaseCache is the layer that protects the GitHub quota: the unauthenticated
// API allows only 60 requests per hour and IP, and the "a new version is
// available" hint in the top bar queries once per full page load. Without the
// cache, a user opening a few tabs would burn the quota, and then a real update
// could no longer be queried at all.

func newTestCache(fetch func(context.Context, *http.Client) (*selfupdate.Release, error)) *releaseCache {
	return &releaseCache{fetch: fetch}
}

func TestReleaseCacheServesFromCache(t *testing.T) {
	calls := 0
	c := newTestCache(func(context.Context, *http.Client) (*selfupdate.Release, error) {
		calls++
		return &selfupdate.Release{TagName: "v0.3.8"}, nil
	})

	for range 5 {
		rel, err := c.get(t.Context(), nil, false, "")
		if err != nil {
			t.Fatalf("get: %v", err)
		}
		if rel.TagName != "v0.3.8" {
			t.Fatalf("TagName = %q", rel.TagName)
		}
	}
	if calls != 1 {
		t.Errorf("5 queries should hit the network only once, got %d", calls)
	}
}

func TestReleaseCacheForceBypasses(t *testing.T) {
	calls := 0
	c := newTestCache(func(context.Context, *http.Client) (*selfupdate.Release, error) {
		calls++
		return &selfupdate.Release{TagName: "v0.3.8"}, nil
	})

	if _, err := c.get(t.Context(), nil, false, ""); err != nil {
		t.Fatal(err)
	}
	// When the user clicks "check for updates" they have to get a live result,
	// otherwise a freshly published version only shows up once the cache expires.
	if _, err := c.get(t.Context(), nil, true, ""); err != nil {
		t.Fatal(err)
	}
	if calls != 2 {
		t.Errorf("force should bypass the cache, expected 2 network hits, got %d", calls)
	}
}

func TestReleaseCacheExpiresAfterTTL(t *testing.T) {
	calls := 0
	c := newTestCache(func(context.Context, *http.Client) (*selfupdate.Release, error) {
		calls++
		return &selfupdate.Release{TagName: "v0.3.8"}, nil
	})

	if _, err := c.get(t.Context(), nil, false, ""); err != nil {
		t.Fatal(err)
	}
	// Move the stored timestamp back so that it has just expired, simulating the
	// TTL running out.
	c.at = time.Now().Add(-releaseTTL - time.Second)
	if _, err := c.get(t.Context(), nil, false, ""); err != nil {
		t.Fatal(err)
	}
	if calls != 2 {
		t.Errorf("after the TTL expired the network should be hit again, expected 2 hits, got %d", calls)
	}
}

func TestReleaseCacheUsesShorterTTLForErrors(t *testing.T) {
	calls := 0
	c := newTestCache(func(context.Context, *http.Client) (*selfupdate.Release, error) {
		calls++
		return nil, errors.New("github is unreachable")
	})

	if _, err := c.get(t.Context(), nil, false, ""); err == nil {
		t.Fatal("an error was expected")
	}
	// The failure result is cached for a while as well, otherwise every page load
	// waits out a timeout for nothing when GitHub is unreachable.
	if _, err := c.get(t.Context(), nil, false, ""); err == nil {
		t.Fatal("an error was expected")
	}
	if calls != 1 {
		t.Errorf("the error should be cached for a short time, expected 1 network hit, got %d", calls)
	}

	// But the TTL of the error has to be clearly shorter than the one of the
	// success, so that it recovers on its own as soon as the network is back.
	if releaseErrTTL >= releaseTTL {
		t.Fatalf("the error TTL(%v) must be shorter than the success TTL(%v)", releaseErrTTL, releaseTTL)
	}
	c.at = time.Now().Add(-releaseErrTTL - time.Second)
	if _, err := c.get(t.Context(), nil, false, ""); err == nil {
		t.Fatal("an error was expected")
	}
	if calls != 2 {
		t.Errorf("after the error TTL expired the request should be retried, expected 2 hits, got %d", calls)
	}
}

func TestReleaseCacheDoesNotPoisonOnCallerCancel(t *testing.T) {
	good := &selfupdate.Release{TagName: "v0.3.8"}
	c := newTestCache(func(ctx context.Context, _ *http.Client) (*selfupdate.Release, error) {
		return good, nil
	})
	if _, err := c.get(t.Context(), nil, false, ""); err != nil {
		t.Fatal(err)
	}

	// A visitor closing the tab cancels the request. That does not mean GitHub
	// is broken, so the "canceled" error must never be written into the cache
	// — otherwise every visitor of the next 30 minutes gets a puzzling error.
	c.fetch = func(ctx context.Context, _ *http.Client) (*selfupdate.Release, error) {
		return nil, ctx.Err()
	}
	c.at = time.Now().Add(-releaseTTL - time.Second) // let the cache expire, forcing a network hit

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, err := c.get(ctx, nil, false, ""); err == nil {
		t.Fatal("when the caller has cancelled the error should be passed through to it")
	}

	// The key invariant: the cancelled call leaves no trace at all — the cache
	// holds neither the "canceled" error nor has lost the previous good result.
	if c.err != nil {
		t.Fatalf("the cancellation error must not be written into the cache, got %v", c.err)
	}
	if c.rel == nil || c.rel.TagName != "v0.3.8" {
		t.Fatalf("the cache should keep the previous good result, got %+v", c.rel)
	}

	// That cancellation brought no new data, so the next visitor has to hit the
	// network again — and gets a normal result, not being affected by the
	// previous cancellation.
	c.fetch = func(context.Context, *http.Client) (*selfupdate.Release, error) {
		return good, nil
	}
	rel, err := c.get(t.Context(), nil, false, "")
	if err != nil {
		t.Fatalf("the normal request after the cancellation must not fail: %v", err)
	}
	if rel == nil || rel.TagName != "v0.3.8" {
		t.Fatalf("a normal result was expected, got %+v", rel)
	}
}

func TestReleaseCacheChangesWithNetwork(t *testing.T) {
	calls := 0
	c := newTestCache(func(context.Context, *http.Client) (*selfupdate.Release, error) {
		calls++
		if calls == 1 {
			return nil, errors.New("direct unavailable")
		}
		return &selfupdate.Release{TagName: "v0.3.21"}, nil
	})
	if _, err := c.get(t.Context(), nil, false, ""); err == nil {
		t.Fatal("expected direct error")
	}
	if _, err := c.get(t.Context(), nil, false, "http://localhost:7897"); err != nil {
		t.Fatal(err)
	}
	if _, err := c.get(t.Context(), nil, false, "http://localhost:7897"); err != nil {
		t.Fatal(err)
	}
	if calls != 2 {
		t.Fatalf("same proxy should reuse cache; calls=%d", calls)
	}
	if _, err := c.get(t.Context(), nil, false, ""); err != nil {
		t.Fatal(err)
	}
	if calls != 3 {
		t.Fatalf("switching back to direct must refetch; calls=%d", calls)
	}
}

func TestUpdateSettingsValidation(t *testing.T) {
	for _, tc := range []struct {
		proxy string
		valid bool
	}{
		{"", true}, {" http://127.0.0.1:7897 ", true}, {"localhost:7897", false},
	} {
		cfg := updateSettings{Proxy: tc.proxy}
		if err := cfg.validate(); (err == nil) != tc.valid {
			t.Errorf("validation: %v", err)
		}
	}
}

func TestDetectDeployDir(t *testing.T) {
	cases := []struct {
		in   string
		want string
	}{
		{"", ""},
		{"/path/to/ARTEX-InsBhrs/data", ""},
		{"relative/data", ""},
		{"/data", ""},
		{"/opt/artex-insbhrs/custom", ""},
		{"/opt/ARTEX-InsBhrs/data", "/opt/ARTEX-InsBhrs"},
		{" /srv/artex-insbhrs/data/ ", "/srv/artex-insbhrs"},
	}
	for _, tc := range cases {
		if got := detectDeployDir(tc.in); got != tc.want {
			t.Errorf("detectDeployDir(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}
