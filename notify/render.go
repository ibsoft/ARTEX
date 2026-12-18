package notify

import (
	"strings"
	"unicode/utf8"
)

const ellipsis = "…"

// TruncateBytes truncates s to at most max bytes, guaranteeing that the result
// is valid UTF-8 and that no character is cut in half.
//
// Why the cut must land on a character boundary: the WeCom group robot's
// markdown has a hard limit of 4096 **bytes** (not characters), and a CJK
// ideograph takes 3 bytes. Slicing by raw bytes would split a character in
// half and produce invalid UTF-8 — the platform would then either reject the
// whole message or display mojibake boxes. Instead this walks backwards from
// the budget position to the nearest rune start byte (utf8.RuneStart tells
// continuation bytes 0b10xxxxxx apart).
//
// max<=0 means no limit. An ellipsis is appended after truncation unless max is
// too small to hold it.
func TruncateBytes(s string, max int) string {
	if max <= 0 || len(s) <= max {
		return s
	}
	budget := max - len(ellipsis)
	suffix := ellipsis
	if budget < 0 {
		// max is shorter than the ellipsis: drop the ellipsis and truncate
		// plainly, so the result does not exceed max.
		budget = max
		suffix = ""
	}
	cut := budget
	for cut > 0 && !utf8.RuneStart(s[cut]) {
		cut--
	}
	return s[:cut] + suffix
}

// OneLine collapses multi-line text into a single line: it folds all
// whitespace and then truncates by character count.
// It is used for the title line of IM messages — summaries often contain
// newlines, and dropping one straight into a table or title breaks the
// layout.
// max<=0 means no length limit.
func OneLine(s string, max int) string {
	s = strings.Join(strings.Fields(s), " ")
	return TruncateRunes(s, max)
}

// TruncateRunes truncates s to at most max characters (not bytes), appending
// an ellipsis when it has to cut.
// max<=0 means no limit.
//
// The difference from TruncateBytes is the platform's unit of measure: WeCom
// limits by bytes, Telegram by characters. Using the wrong one does not raise
// an error, it merely cuts the message far shorter than expected (a CJK
// ideograph is 3 bytes, so a 4096-byte budget holds only about 1365 of them),
// so both functions are kept and chosen per channel.
func TruncateRunes(s string, max int) string {
	if max <= 0 {
		return s
	}
	runes := []rune(s)
	if len(runes) <= max {
		return s
	}
	if max <= 1 {
		return string(runes[:max])
	}
	return string(runes[:max-1]) + ellipsis
}

// TruncateHTML truncates an HTML fragment by character count and guarantees
// that no half tag is produced.
//
// Truncating HTML by characters cuts out fragments such as `<a href="htt`,
// and the platform parser either rejects the whole message with an error or
// swallows the rest of the body as an attribute value. The approach here is:
// truncate by characters first, then check whether the tail holds an unclosed
// `<` and, if so, back up to just before it.
//
// Tag balancing (closing </b> and friends) is deliberately not done: Telegram's
// HTML parser closes unclosed tags on its own, while implementing balancing
// here would have to handle quotes inside attributes, comments and self-closing
// tags — complexity out of all proportion to the benefit.
func TruncateHTML(s string, max int) string {
	if max <= 0 || len([]rune(s)) <= max {
		return s
	}
	cut := TruncateRunes(s, max)
	// If the tail is a fragment starting with `<` (no `>` after the last `<`),
	// back up to just before the `<`.
	if lt := strings.LastIndex(cut, "<"); lt >= 0 && !strings.Contains(cut[lt:], ">") {
		cut = cut[:lt]
	}
	// If the tail is a cut-off HTML entity (e.g. `&amp;` cut to `&amp`), back
	// up as well. An entity fragment can make a parser that only understands
	// entities reject the **whole message** — digest messages over the length
	// limit are common enough that it is not worth losing an entire
	// notification for it.
	if amp := strings.LastIndex(cut, "&"); amp >= 0 && !strings.Contains(cut[amp:], ";") {
		cut = cut[:amp]
	}
	return cut
}

// packItemCount computes how many items fit **completely** within the budget,
// so digest messages can be packed whole items at a time.
//
// Why pack whole items instead of rendering everything and truncating:
// truncation makes the second half of the items disappear, while their
// delivery records are still marked as delivered — invisible in the message
// and invisible in the delivery history, and the finding is simply gone.
// After packing whole items, the ones that do not fit stay in the store and
// become the next batch, and the count returned to the caller is exactly the
// number of items this message really delivered.
//
// Parameters: maxSize<=0 means no limit; reserve is the space set aside for
// the message header and footer; size performs the measurement (each platform
// uses a different unit: WeCom/DingTalk count bytes, Telegram counts
// characters — using the wrong one does not raise an error, it just squeezes
// the message far below the limit); render turns the idx-th item into its
// actual text — the length varies with the content and cannot be estimated.
//
// It returns at least 1 (as long as there are items). Even a pathologically
// long single item is emitted and caught by the caller's final truncation,
// otherwise one overlong finding would block the whole batch forever.
func packItemCount(items []Item, maxSize, reserve int, footer string, size func(string) int, render func(Item, int) string) int {
	if maxSize <= 0 {
		return len(items)
	}
	budget := maxSize - reserve - size(footer)
	if budget < 0 {
		budget = 0
	}
	used := 0
	for i, it := range items {
		used += size(render(it, i))
		if used > budget && i > 0 {
			return i
		}
	}
	return len(items)
}

// byteSize / runeSize are the two measurement units of packItemCount. They
// are named so that call sites do not carry a bare func(s string) int closure,
// which would make it hard to see at a glance which unit is in use.
func byteSize(s string) int { return len(s) }
func runeSize(s string) int { return utf8.RuneCountInString(s) }

// assetLine renders an asset list into a single display line, omitting the
// rest and noting the total when there are more than limit entries.
// One finding may be anchored to dozens of assets, and listing them all would
// burst the message.
func assetLine(assets []string, limit int) string {
	if len(assets) == 0 {
		return ""
	}
	if limit <= 0 || len(assets) <= limit {
		return strings.Join(assets, ", ")
	}
	return strings.Join(assets[:limit], ", ") + " and " + itoa(len(assets)) + " more"
}

// itoa is a short alias for strconv.Itoa, used only to build display text so
// that strconv does not have to be imported everywhere.
func itoa(n int) string {
	if n == 0 {
		return "0"
	}
	neg := n < 0
	if neg {
		n = -n
	}
	var buf [20]byte
	i := len(buf)
	for n > 0 {
		i--
		buf[i] = byte('0' + n%10)
		n /= 10
	}
	if neg {
		i--
		buf[i] = '-'
	}
	return string(buf[i:])
}
