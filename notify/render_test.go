package notify

import (
	"strings"
	"testing"
	"unicode/utf8"
)

func TestTruncateBytesKeepsValidUTF8(t *testing.T) {
	// This is the most important invariant of the package. WeCom limits by
	// **bytes** and a CJK ideograph takes 3 bytes, so any implementation that cuts
	// by raw bytes splits a character in half and produces invalid UTF-8, which
	// the platform rejects.
	// Several mixed CJK/Latin inputs with coprime lengths are used to hit every
	// possible cut point.
	inputs := []string{
		"Chinese test content",
		"mixed → € content",
		"aé★b€c→d",
		"🔴🟠🟡🔵", // a 4-byte emoji, a wrong cut is even more obvious
		strings.Repeat("★", 100),
	}
	for _, in := range inputs {
		for max := 1; max <= len(in)+2; max++ {
			got := TruncateBytes(in, max)
			if !utf8.ValidString(got) {
				t.Fatalf("input %q max=%d: produced invalid UTF-8 %q", in, max, got)
			}
			if len(got) > max {
				t.Fatalf("input %q max=%d: the result is %d bytes, above the limit", in, max, len(got))
			}
			// The content must not be altered when it was not truncated.
			if len(in) <= max && got != in {
				t.Fatalf("input %q max=%d: the content was altered although the limit was not exceeded -> %q", in, max, got)
			}
		}
	}
}

func TestTruncateBytesZeroMeansUnlimited(t *testing.T) {
	long := strings.Repeat("x", 10000)
	if got := TruncateBytes(long, 0); got != long {
		t.Fatal("max=0 should mean no limit")
	}
	if got := TruncateBytes(long, -5); got != long {
		t.Fatal("max<0 should mean no limit")
	}
}

func TestTruncateBytesEllipsisBudget(t *testing.T) {
	// When max is smaller than the ellipsis itself, appending the ellipsis must
	// not push the result over the limit.
	got := TruncateBytes("abcdefgh", 1)
	if len(got) > 1 {
		t.Fatalf("with max=1 the result %q has the length %d, above the limit", got, len(got))
	}
	// In the normal case the result carries the ellipsis.
	if got := TruncateBytes("abcdefgh", 5); !strings.HasSuffix(got, ellipsis) {
		t.Fatalf("expected the ellipsis, got %q", got)
	}
}

func TestTruncateRunesCountsCharactersNotBytes(t *testing.T) {
	// The difference in unit between TruncateBytes and this function has to be
	// preserved: Telegram limits by characters, and using the byte unit would cut
	// a CJK message down to a third.
	s := "★✦✧✩✪✫✬✭✮✯"
	got := TruncateRunes(s, 5)
	if n := utf8.RuneCountInString(got); n != 5 {
		t.Fatalf("expected 5 characters, got %d (%q)", n, got)
	}
	// The same string measured in bytes should be clearly shorter.
	if utf8.RuneCountInString(TruncateBytes(s, 5)) >= 5 {
		t.Fatal("the byte unit should not produce the same character count as the character unit")
	}
}

func TestOneLineCollapsesWhitespace(t *testing.T) {
	got := OneLine("first line\n\nsecond line\twith a tab   and spaces", 0)
	if strings.ContainsAny(got, "\n\t") {
		t.Fatalf("all whitespace should have been collapsed, got %q", got)
	}
	if strings.Contains(got, "  ") {
		t.Fatalf("consecutive spaces should not be kept, got %q", got)
	}
	// After the truncation it must still be readable and valid.
	got = OneLine("★✦✧✩✪✫✬✭✮✯", 4)
	if n := utf8.RuneCountInString(got); n != 4 {
		t.Fatalf("expected 4 characters, got %d (%q)", n, got)
	}
}

func TestTruncateHTMLNeverCutsTagInHalf(t *testing.T) {
	// Truncating HTML directly cuts out fragments such as `<a href="htt`, and
	// the platform rejects the whole message.
	s := `<b>title</b>body body body<a href="https://example.com/very/long/path">View details</a>`
	for max := 1; max <= utf8.RuneCountInString(s)+2; max++ {
		got := TruncateHTML(s, max)
		if n := utf8.RuneCountInString(got); max > 0 && n > max {
			t.Fatalf("max=%d: the result is %d characters, above the limit", max, n)
		}
		// The tail must not hold an unclosed `<` (i.e. a `<` without a `>` after it).
		if lt := strings.LastIndex(got, "<"); lt >= 0 && !strings.Contains(got[lt:], ">") {
			t.Fatalf("max=%d: the tail tag was cut -> %q", max, got)
		}
	}
}

func TestAssetLineOmitsExcess(t *testing.T) {
	if got := assetLine(nil, 3); got != "" {
		t.Fatalf("no assets should return an empty string, got %q", got)
	}
	if got := assetLine([]string{"a", "b"}, 3); got != "a, b" {
		t.Fatalf("below the limit everything should be listed, got %q", got)
	}
	// When the limit is exceeded the total has to be noted, otherwise the reader
	// does not know how many assets are still missing.
	got := assetLine([]string{"a", "b", "c", "d", "e"}, 2)
	if !strings.Contains(got, "and 5 more") {
		t.Fatalf("the total of 5 should be noted, got %q", got)
	}
}

func TestSeverityAndStatusLabels(t *testing.T) {
	if AtLeast("", "low") {
		t.Fatal("an empty severity ranks 0 and should be blocked by any threshold")
	}
	if !AtLeast("critical", "") {
		t.Fatal("an empty threshold should let everything through")
	}
	if got := StatusLabel("fixed"); got != "Fixed" {
		t.Fatalf("the status mapping is wrong, got %q", got)
	}
	// An unknown status is echoed verbatim; no label is invented.
	if got := StatusLabel("weird_status"); got != "weird_status" {
		t.Fatalf("an unknown status should be echoed verbatim, got %q", got)
	}
}

// TestTruncateHTMLNeverCutsEntity covers a gap pointed out by the audit: the
// truncation has to avoid half a tag and also a cut-off HTML entity.
//
// After `&amp;` is cut to `&amp`, a parser that only understands entities
// may reject the **whole** message — and overlong digest messages are common
// enough that it is not worth it.
func TestTruncateHTMLNeverCutsEntity(t *testing.T) {
	s := "aaaa&amp;bbbb&lt;cccc&quot;dddd"
	for max := 1; max <= utf8.RuneCountInString(s)+2; max++ {
		got := TruncateHTML(s, max)
		// The tail must not hold an entity fragment (a `&` without its `;`).
		if amp := strings.LastIndex(got, "&"); amp >= 0 && !strings.Contains(got[amp:], ";") {
			t.Fatalf("max=%d: the tail kept the entity fragment %q", max, got[amp:])
		}
		if strings.Contains(got, "&amp\x00") {
			t.Fatalf("max=%d: a malformed entity appeared", max)
		}
	}
}
