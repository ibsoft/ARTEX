package notify

import (
	"context"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"
)

// This file covers two related hardenings:
//   ① the delivery address must not use the server as a springboard into the
//      internal network or the cloud metadata (SSRF)
//   ② the error message of the address validation must not carry the
//      credentials of the address
//
// About the test environment: many cases of this package use httptest fake
// receivers on 127.0.0.1, which the guard blocks by default. TestMain
// therefore turns AllowLocalTargetsEnv on globally, while every SSRF case
// below clears it explicitly to assert the **refuse by default** behaviour.

func TestMain(m *testing.M) {
	// Let the ordinary cases reach the local fake receivers; the SSRF cases clear
	// it themselves for the duration of the case.
	_ = os.Setenv(AllowLocalTargetsEnv, "1")
	os.Exit(m.Run())
}

// TestDialGuardRejectsLoopbackByDefault is the core assertion of the SSRF
// protection: with the default configuration a delivery to a loopback address
// must be refused by the **connection layer**.
func TestDialGuardRejectsLoopbackByDefault(t *testing.T) {
	var hit bool
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		hit = true
		_, _ = io.WriteString(w, `{"errcode":0}`)
	}))
	defer srv.Close()

	t.Setenv(AllowLocalTargetsEnv, "") // close the escape hatch = the default behaviour
	_, err := (dingTalkChannel{}).Send(context.Background(),
		map[string]any{"webhook": srv.URL + "/robot/send"}, Message{Items: []Item{{Severity: "high"}}})
	if err == nil {
		t.Fatal("by default a delivery to a loopback address must not be allowed")
	}
	if hit {
		t.Fatal("the request already reached the local service — the guard did not work")
	}
	// The error message has to tell the user how to open it up (a local SMTP
	// relay is a legitimate configuration).
	if !strings.Contains(err.Error(), AllowLocalTargetsEnv) {
		t.Errorf("the refusal message should explain how to open it up explicitly: %v", err)
	}
}

// TestDialGuardAllowsLoopbackWhenOptedIn is the mirror case: it has to work
// once it is explicitly enabled, otherwise legitimate deployments such as a
// local postfix or an in-house relay are put out of business by a blanket
// ban.
func TestDialGuardAllowsLoopbackWhenOptedIn(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = io.WriteString(w, `{"errcode":0,"errmsg":"ok"}`)
	}))
	defer srv.Close()

	t.Setenv(AllowLocalTargetsEnv, "1")
	if _, err := (dingTalkChannel{}).Send(context.Background(),
		map[string]any{"webhook": srv.URL + "/robot/send"}, Message{Items: []Item{{Severity: "high"}}}); err != nil {
		t.Fatalf("after it was explicitly enabled the delivery should work: %v", err)
	}
}

func TestIsBlockedDialIP(t *testing.T) {
	blocked := []string{
		"127.0.0.1", "127.1.2.3", "::1",
		"169.254.169.254", // the cloud metadata endpoint — the main reason this function exists
		"169.254.1.1", "fe80::1",
		"0.0.0.0", "::",
		"224.0.0.1", "ff02::1",
		"::ffff:127.0.0.1", // the IPv4-mapped form has to be converted back before the check, otherwise it is a bypass
		"",
	}
	for _, s := range blocked {
		if !isBlockedDialIP(net.ParseIP(s)) {
			t.Errorf("%s should be rejected", s)
		}
	}
	// RFC1918 private networks are **deliberately allowed**: an in-house
	// Mattermost or SMTP relay is a common legitimate use.
	// This assertion pins the trade-off down — if somebody ever adds a private
	// network check here, it fails and forces a conscious decision (instead of
	// silently putting a batch of deployments out of business).
	allowed := []string{"10.0.0.5", "172.16.3.4", "192.168.1.10", "8.8.8.8", "2606:4700::1111"}
	for _, s := range allowed {
		if isBlockedDialIP(net.ParseIP(s)) {
			t.Errorf("%s should be allowed (a private network is a common legitimate delivery target)", s)
		}
	}
}

// TestValidateHTTPURLRejectsLiteralPrivateTargets covers the early hint at
// configuration time: a literal IP should be rejected when it is saved and
// not only when the first delivery fails.
func TestValidateHTTPURLRejectsLiteralPrivateTargets(t *testing.T) {
	t.Setenv(AllowLocalTargetsEnv, "")
	for _, raw := range []string{
		"http://127.0.0.1:8080/hook",
		"http://169.254.169.254/latest/meta-data/",
		"http://[::1]:8080/hook",
	} {
		if err := validateHTTPURL(raw); err == nil {
			t.Errorf("%s should be rejected at configuration time", raw)
		}
	}
	// Public and private addresses pass as usual (the private ones are left to
	// the dialing phase, which does not block them).
	for _, raw := range []string{"https://oapi.dingtalk.com/robot/send", "http://10.0.0.9/hook"} {
		if err := validateHTTPURL(raw); err != nil {
			t.Errorf("%s should pass the validation: %v", raw, err)
		}
	}
}

// TestValidateHTTPURLErrorNeverLeaksCredentials is the branch the audit
// pointed out that I had missed in the previous round.
//
// When url.Parse **fails** it returns a *url.Error whose Error() contains the
// full original URL. In the previous round only the error returned by
// http.Client.Do was redacted and this spot was missed; and the "permanent
// failure path" cases added back then (file://, gopher://, ftp://) can all
// actually be parsed by url.Parse and take the scheme branch, so an all-green
// run proved nothing about the safety of this path — it was a false
// guarantee.
func TestValidateHTTPURLErrorNeverLeaksCredentials(t *testing.T) {
	cases := []string{
		"http://127.0.0.1/%zz?access_token=" + leakProbeToken,         // an illegal percent escape
		"https://a.example.com:port/x?access_token=" + leakProbeToken, // a non-numeric port
		"http://[::1?access_token=" + leakProbeToken,                  // unbalanced brackets
	}
	for _, raw := range cases {
		// First confirm that this input **really** makes url.Parse fail. Without
		// that step the case could silently take a different branch (which is how the
		// false guarantee of the previous round arose).
		if _, err := url.Parse(raw); err == nil {
			t.Errorf("%q should fail to parse, otherwise this case does not cover the target branch", raw)
			continue
		}
		err := validateHTTPURL(raw)
		if err == nil {
			t.Errorf("%q should fail the validation", raw)
			continue
		}
		assertNoSecret(t, err.Error(), leakProbeToken)
	}
	// Make sure the wrapping in the channel layer does not carry the address out
	// either.
	t.Setenv(AllowLocalTargetsEnv, "")
	err := (dingTalkChannel{}).Validate(map[string]any{"webhook": cases[0]})
	if err == nil {
		t.Fatal("an invalid address should fail the validation")
	}
	assertNoSecret(t, err.Error(), leakProbeToken)
}

// TestEmailDialGuardRejectsLoopbackByDefault covers the dial guard of the
// SMTP channel.
//
// The email channel used to use a bare net.Dialer, the only gap in the whole
// SSRF protection: a host of 169.254.169.254 or 127.0.0.1 connects directly,
// and when the smtp.NewClient handshake fails it wraps the line returned by
// the peer into the error, which last_error echoes through the delivery
// history API — exactly the semi-blind read primitive that the other channels
// had already closed; the timing difference between "connection refused" and
// "timeout" can even be used to probe ports.
//
// The TestMain of this package turns AllowLocalTargetsEnv on globally (many
// cases use fake receivers on 127.0.0.1), so this case has to clear it
// itself — otherwise it passes whether the guard is there or not, which is
// exactly why the gap was not noticed by any test at the time.
func TestEmailDialGuardRejectsLoopbackByDefault(t *testing.T) {
	f := newFakeSMTP(t)
	cfg := emailCfg(t, f, nil)

	t.Setenv(AllowLocalTargetsEnv, "") // close the escape hatch = the default behaviour
	_, err := (emailChannel{}).Send(context.Background(), cfg, singleMsg())
	if err == nil {
		t.Fatal("by default an email must not be delivered to a loopback address")
	}
	// The connection must not even be established: the guard stops it in the
	// Control hook and the EHLO is never sent.
	if f.sawCommand("EHLO") || f.sawCommand("HELO") {
		t.Fatal("the SMTP session was established — the guard did not work")
	}
	// The error message has to tell the user how to open it up (a local postfix
	// relay is a legitimate configuration).
	if !strings.Contains(err.Error(), AllowLocalTargetsEnv) {
		t.Errorf("the refusal message should explain how to open it up explicitly: %v", err)
	}
}

// TestEmailDialGuardAllowsLoopbackWhenOptedIn is the paired mirror case:
// once it is explicitly enabled the delivery has to work normally. An
// in-house SMTP server or a local relay is a very common deployment, so the
// guard must not ban them outright.
func TestEmailDialGuardAllowsLoopbackWhenOptedIn(t *testing.T) {
	f := newFakeSMTP(t)
	cfg := emailCfg(t, f, nil)

	t.Setenv(AllowLocalTargetsEnv, "1")
	if _, err := (emailChannel{}).Send(context.Background(), cfg, singleMsg()); err != nil {
		t.Fatalf("after it was explicitly enabled the local SMTP should be deliverable: %v", err)
	}
	if !f.sawCommand("EHLO") {
		t.Fatal("no EHLO was seen — the session was not really established")
	}
}
