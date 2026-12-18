package notify

import (
	"context"
	"crypto/tls"
	"encoding/base64"
	"errors"
	"fmt"
	"mime"
	"net"
	"net/smtp"
	"strconv"
	"strings"
	"time"
)

// emailDialTimeout / emailSessionTimeout bound the connection setup and the
// whole SMTP session respectively.
// net/smtp has no timeout mechanism of its own, so without these two a stuck
// peer leaves the delivery goroutine hanging forever — and the dispatcher
// processes deliveries serially in a single goroutine, which would stall the
// entire notification system.
const (
	emailDialTimeout    = 10 * time.Second
	emailSessionTimeout = 45 * time.Second
)

// emailChannel implements SMTP email delivery.
type emailChannel struct{}

func (emailChannel) Kind() string { return KindEmail }

// Email has no platform rate limit, but it should not be used to spam; a
// generous default is fine.
func (emailChannel) DefaultRatePerMin() int { return 60 }

// Only the password is masked. The SMTP host, the account and the recipients
// are not secrets, and masking them would only make editing harder.
func (emailChannel) SecretKeys() []string { return []string{"password"} }

// host/port decide which server receives the password; tls decides whether the
// transport is encrypted. A change to any of the three requires taking a fresh
// stance on the password — which also means that turning TLS off has to
// explicitly carry the credentials instead of being a casual one-character
// edit.
func (emailChannel) DestinationKeys() []string { return []string{"host", "port", "tls"} }

func (emailChannel) Validate(cfg map[string]any) error {
	if cfgString(cfg, "host") == "" {
		return errors.New("missing SMTP server address")
	}
	port := cfgInt(cfg, "port")
	if port <= 0 || port > 65535 {
		return errors.New("invalid SMTP port (expected 1-65535)")
	}
	if cfgString(cfg, "from") == "" {
		return errors.New("missing sender address")
	}
	if len(cfgStrings(cfg, "to")) == 0 {
		return errors.New("at least one recipient address is required")
	}
	return nil
}

func (c emailChannel) Send(ctx context.Context, cfg map[string]any, m Message) (int, error) {
	if err := c.Validate(cfg); err != nil {
		return 0, Permanent(err)
	}
	host := cfgString(cfg, "host")
	port := cfgInt(cfg, "port")
	from := cfgString(cfg, "from")
	to := cfgStrings(cfg, "to")
	username := cfgString(cfg, "username")
	password := cfgString(cfg, "password")
	implicitTLS := cfgBool(cfg, "tls")

	msg, err := buildEmailMessage(from, to, m)
	if err != nil {
		return 0, Permanent(err)
	}

	addr := net.JoinHostPort(host, strconv.Itoa(port))
	client, err := emailDial(ctx, addr, host, implicitTLS)
	if err != nil {
		return 0, err
	}
	defer client.Close()

	// STARTTLS: upgrade when the peer supports it. Credentials must not be
	// sent over a plaintext session (see the auth note below).
	if !implicitTLS {
		if ok, _ := client.Extension("STARTTLS"); ok {
			if err := client.StartTLS(&tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}); err != nil {
				return 0, fmt.Errorf("STARTTLS failed: %w", err)
			}
		}
	}
	if username != "" {
		if err := client.Auth(smtp.PlainAuth("", username, password, host)); err != nil {
			// smtp.PlainAuth refuses to send credentials over an unencrypted
			// connection (unless the target is localhost).
			// This is **correct** security behaviour and must not be bypassed,
			// but the reason has to be spelled out — otherwise the user only
			// sees "unencrypted connection" and has no idea what to do.
			if strings.Contains(err.Error(), "unencrypted connection") {
				return 0, Permanent(fmt.Errorf("refusing to send credentials: the connection is not encrypted. Please enable TLS, or use port 465 (implicit TLS), or tick the \"Enable TLS\" option (%w)", err))
			}
			return 0, Permanent(fmt.Errorf("SMTP authentication failed: %w", err))
		}
	}
	if err := client.Mail(from); err != nil {
		return 0, smtpStageError(fmt.Sprintf("sender %s rejected", from), err)
	}
	for _, rcpt := range to {
		if err := client.Rcpt(rcpt); err != nil {
			return 0, smtpStageError(fmt.Sprintf("recipient %s rejected", rcpt), err)
		}
	}
	w, err := client.Data()
	if err != nil {
		return 0, fmt.Errorf("SMTP DATA failed: %w", err)
	}
	if _, err := w.Write([]byte(msg)); err != nil {
		return 0, fmt.Errorf("failed to write the email body: %w", err)
	}
	if err := w.Close(); err != nil {
		return 0, fmt.Errorf("failed to submit the email: %w", err)
	}
	// A failing Quit does not change the fact that "the server accepted the
	// email", so its error is ignored.
	_ = client.Quit()
	// Email has no length truncation (the whole HTML body is sent), so the
	// whole batch counts as delivered.
	return len(m.Items), nil
}

// emailDial establishes the SMTP connection.
//
// implicitTLS=true uses the "TLS right after connecting" style of port 465;
// false connects in plaintext on 25/587 and then upgrades with STARTTLS. The
// two must not be mixed: sending a plaintext greeting to port 465 gets the
// connection dropped right away.
//
// The session deadline is set at the **point of connection** (rather than
// added afterwards), because net/smtp's Client hides the underlying connection
// in an unexported field that outsiders cannot reach; once the connection has
// been handed over, only a deadline set in advance can back it up. This also
// covers the blocking of the handshake phase.
// The Control hook is blockInternalDial, the same guard the HTTP-based
// channels share. Without it SMTP is the one gap in the whole SSRF
// protection: a host of 169.254.169.254 or 127.0.0.1 connects directly, and
// when smtp.NewClient fails during the handshake it wraps the line returned
// by the peer into the error, which last_error echoes through the delivery
// history API — a semi-blind read primitive; the timing difference between
// "connection refused" and "timeout" can even be used to probe ports. The
// dialing phase is the point where the check finally takes effect, and it
// also covers DNS rebinding.
func emailDial(ctx context.Context, addr, host string, implicitTLS bool) (*smtp.Client, error) {
	d := &net.Dialer{Timeout: emailDialTimeout, Control: blockInternalDial}
	var conn net.Conn
	var err error
	if implicitTLS {
		conn, err = tls.DialWithDialer(d, "tcp", addr, &tls.Config{ServerName: host, MinVersion: tls.VersionTLS12})
	} else {
		conn, err = d.DialContext(ctx, "tcp", addr)
	}
	if err != nil {
		return nil, fmt.Errorf("failed to connect to the SMTP server: %w", err)
	}
	_ = conn.SetDeadline(time.Now().Add(emailSessionTimeout))
	client, err := smtp.NewClient(conn, host)
	if err != nil {
		conn.Close()
		return nil, fmt.Errorf("SMTP handshake failed: %w", err)
	}
	return client, nil
}

// smtpStageError splits a stage failure into "retryable" and "permanent"
// according to the SMTP reply code.
//
// Why the distinction is mandatory: the semantics of SMTP 4xx and 5xx are
// completely different —
//   - 4xx (450 greylisted, 451 local error, 452 insufficient storage) is a
//     **temporary** rejection and the correct response is to retry later;
//     greylisting in particular is hit on almost every first delivery.
//   - 5xx (550 unknown user, 553 invalid address) is a permanent rejection
//     where retrying is pointless.
//
// Treating everything as permanent would make a mail server with greylisting
// enabled push **every** notification into failed after its first attempt —
// and that is exactly the class of failure automatic retry exists for.
// The reply code is taken from the first three digits of the error text; when
// no code can be found the failure is treated as retryable (better to try once
// more than to kill a possibly transient failure just because it could not be
// parsed).
func smtpStageError(what string, err error) error {
	code := smtpReplyCode(err.Error())
	if code >= 500 && code < 600 {
		return Permanent(fmt.Errorf("%s: %w", what, err))
	}
	return fmt.Errorf("%s: %w", what, err)
}

// smtpReplyCode extracts the leading three-digit reply code from an SMTP
// error text and returns 0 when there is none.
// net/smtp does not export the error code field, so it can only be read from
// the text; the format is "450 4.7.1 ...".
func smtpReplyCode(text string) int {
	if len(text) < 3 {
		return 0
	}
	n, err := strconv.Atoi(text[:3])
	if err != nil {
		return 0
	}
	return n
}

// buildEmailMessage assembles a complete RFC 5322 email.
//
// The body is base64-encoded for two reasons: SMTP limits a line to 1000
// bytes and an HTML body (especially a digest email) easily produces
// overlong lines; and base64 never produces a line starting with ".", which
// saves the trouble of SMTP dot-stuffing.
func buildEmailMessage(from string, to []string, m Message) (string, error) {
	var b strings.Builder
	fmt.Fprintf(&b, "From: %s\r\n", from)
	fmt.Fprintf(&b, "To: %s\r\n", strings.Join(to, ", "))
	// A non-ASCII subject must be RFC 2047 encoded, otherwise clients display
	// it as mojibake.
	fmt.Fprintf(&b, "Subject: %s\r\n", mime.QEncoding.Encode("utf-8", htmlTitle(m)))
	b.WriteString("MIME-Version: 1.0\r\n")
	b.WriteString("Content-Type: text/html; charset=\"UTF-8\"\r\n")
	b.WriteString("Content-Transfer-Encoding: base64\r\n")
	// Email has no hard length limit, so the body is not truncated.
	b.WriteString("\r\n")
	encoded := base64.StdEncoding.EncodeToString([]byte(htmlBody(m, 0)))
	// base64 is wrapped at 76 characters, as required by RFC 2045.
	for len(encoded) > 76 {
		b.WriteString(encoded[:76] + "\r\n")
		encoded = encoded[76:]
	}
	b.WriteString(encoded + "\r\n")
	return b.String(), nil
}
