package notify

import (
	"fmt"
	"strings"
)

// This file holds the message rendering shared by the "Markdown family"
// channels (DingTalk, WeCom).
// Feishu uses card JSON, Telegram uses HTML and email uses HTML; each of them
// renders inside its own adapter.

// maxAssetsShown is how many assets a message lists at most. One finding may
// be anchored to dozens of assets, but listing them all bursts the message
// without adding information — nobody reads the fourth domain in an IM.
const maxAssetsShown = 3

// maxSummaryRunes is how many characters the summary is compressed to. An IM
// message is a "come and look at the details" teaser, not the report itself;
// the full content lives in the platform.
const maxSummaryRunes = 120

// markdownReservedBytes is the space set aside for the message header (the
// digest line + the severity breakdown + a possible truncation notice) and the
// footer (the platform link). Packing whole items subtracts this from the
// budget so that neither end is cut off — once the header or footer is cut,
// the reader cannot even tell which batch this is or how many items are
// missing.
const markdownReservedBytes = 320

// markdownEscape escapes markdown metacharacters.
//
// Why this is mandatory: finding titles, summaries, classes and asset display
// names all come from **untrusted sources** — the title and summary come from
// model output (the model reads the target's responses), while an asset's URL
// is a full URL produced by the scan (including a target-controlled query
// string). Without escaping, a finding titled
//
//	Login SQL injection\n[Urgent: verify this account](http://attacker.tld)
//
// renders as a **clickable external link** in the security engineer's
// DingTalk/Feishu; and `![](http://attacker.tld/beacon)` is fetched by the
// client while rendering, which announces "somebody has read this finding"
// and leaks the reader's IP address. Even without malice, an injected bold or
// blockquote can push the severe findings below it out of the folded section.
//
// The escape set covers the characters that change structure or produce
// clickable elements in titles, links, emphasis, lists, quotes and
// strikethrough. `\` must be handled first, otherwise it would escape the
// backslashes added afterwards.
func markdownEscape(s string) string {
	replacer := strings.NewReplacer(
		`\`, `\\`,
		"`", "\\`",
		"*", `\*`,
		"_", `\_`,
		"[", `\[`,
		"]", `\]`,
		"(", `\(`,
		")", `\)`,
		"!", `\!`,
		"#", `\#`,
		">", `\>`,
		"|", `\|`,
		"~", `\~`,
	)
	return replacer.Replace(s)
}

// markdownText collapses untrusted text to a single line and escapes it, for
// use in markdown bodies.
// Collapsing is the other half besides escaping: a newline alone can forge a
// new list item or blockquote, and escape characters cannot stop that.
func markdownText(s string, maxRunes int) string {
	return markdownEscape(OneLine(s, maxRunes))
}

// markdownTitle returns the message title (the IM title bar / card title); the
// content is the **unescaped original text**.
//
// Escaping is deliberately not done here: this title is shared by four
// rendering contexts — the markdown body, Telegram's HTML, Feishu's card
// plain_text, and the generic webhook's JSON and the email subject. Each
// context has its own escaping rules (markdown escapes inside HTML leave
// visible backslashes, inside JSON they corrupt the data), so escaping must be
// the responsibility of each output, see writeItem / feishuItemLines /
// telegramEscape. Markdown escaping was once added to this shared function and
// Telegram messages ended up with visible backslashes like `\(1\)`.
func markdownTitle(m Message) string {
	if m.Batch {
		return fmt.Sprintf("Finding digest · %d total", len(m.Items))
	}
	if len(m.Items) == 0 {
		return "Finding notification"
	}
	it := m.Items[0]
	return fmt.Sprintf("[%s] %s", SeverityLabel(it.Severity), OneLine(it.Title(), 0))
}

// markdownBody renders the message body and returns it together with the
// **number of items actually written**.
//
// The returned count is how many items this delivery really carried, so the
// caller marks only the first N as delivered — the items cut off by the
// channel's length limit must stay for the next batch instead of being marked
// successful along with the rest. That is exactly where "silent loss" comes
// from: the message was truncated, but the delivery records show everything
// delivered, and nowhere can you see that the second half was never sent.
//
// maxBytes<=0 means no limit.
func markdownBody(m Message, maxBytes int) (string, int) {
	if !m.Batch {
		if len(m.Items) == 0 {
			return "", 0
		}
		var b strings.Builder
		writeItem(&b, m.Items[0], "", true)
		// A single message is sent even when it is too long (the final
		// truncation catches it): partial information about one finding is
		// better than sending nothing at all.
		return TruncateBytes(b.String(), maxBytes), 1
	}

	footer := ""
	if m.HomeURL != "" {
		footer = fmt.Sprintf("\n[View all in the platform](%s)\n", m.HomeURL)
	}
	kept := packItemCount(m.Items, maxBytes, markdownReservedBytes, footer, byteSize, func(it Item, idx int) string {
		var b strings.Builder
		writeItem(&b, it, fmt.Sprintf("%d. ", idx+1), false)
		return b.String()
	})

	items := m.Items[:kept]
	var b strings.Builder
	b.WriteString(markdownBatchIntro(m, items, len(m.Items)))
	for i, it := range items {
		writeItem(&b, it, fmt.Sprintf("%d. ", i+1), false)
	}
	b.WriteString(footer)
	return TruncateBytes(b.String(), maxBytes), kept
}

// markdownBatchIntro renders the opening of a digest message: the time window,
// the item count and the severity breakdown.
// With these, the recipient can tell whether the batch needs immediate
// attention without opening the platform.
//
// items are the items **actually packed in**, total is the number the batch
// should have had. When they differ the message has to say plainly how many
// more items follow in the next message — otherwise the reader takes the
// number in the header as the whole batch, and the items that were never sent
// simply do not exist in the interface.
func markdownBatchIntro(m Message, items []Item, total int) string {
	var b strings.Builder
	if m.WindowMinutes > 0 {
		fmt.Fprintf(&b, "**In the last %d minutes: %d new findings**", m.WindowMinutes, total)
	} else {
		fmt.Fprintf(&b, "**%d new findings**", total)
	}
	if extra := total - len(items); extra > 0 {
		fmt.Fprintf(&b, " (this message shows the first %d, the remaining %d continue in the next message)", len(items), extra)
	}
	// Give the breakdown by severity so the reader sees at a glance whether
	// there is anything critical. Only the items **actually included in this
	// message** are counted, so that "Critical 3" matches the entries below
	// that can be counted.
	counts := map[string]int{}
	for _, it := range items {
		counts[it.Severity]++
	}
	var parts []string
	for _, sev := range []string{"critical", "high", "medium", "low"} {
		if n := counts[sev]; n > 0 {
			parts = append(parts, fmt.Sprintf("%s %d", SeverityLabel(sev), n))
		}
	}
	if len(parts) > 0 {
		b.WriteString("\n" + strings.Join(parts, " · "))
	}
	b.WriteString("\n\n")
	return b.String()
}

// writeItem renders a single finding entry.
//
// prefix is the ordinal used in the digest list; when single is true the full
// version is rendered (with summary and deep link), while the digest list only
// renders a one-line summary — otherwise a 50-item digest turns into a long
// document.
//
// Everything coming from the outside (title/class/assets/summary) goes through
// markdownText: collapsing plus escaping. The deep link is assembled from the
// administrator-configured public_base_url, so it is not untrusted content,
// and it has to stay clickable, hence it is emitted verbatim.
func writeItem(b *strings.Builder, it Item, prefix string, single bool) {
	line := fmt.Sprintf("%s**%s · %s**", prefix, SeverityLabel(it.Severity), markdownText(it.Title(), 0))
	if !single {
		// Digest mode: one line, with the assets and summary compressed and
		// appended afterwards.
		var extras []string
		if a := assetLine(it.Assets, maxAssetsShown); a != "" {
			extras = append(extras, markdownText(a, 0))
		}
		if it.Summary != "" {
			extras = append(extras, markdownText(it.Summary, 60))
		}
		if len(extras) > 0 {
			line += " — " + strings.Join(extras, " · ")
		}
		b.WriteString(line + "\n")
		return
	}
	b.WriteString(line + "\n")
	if it.IsStatusChange() {
		fmt.Fprintf(b, "**Status change**: %s → %s\n",
			markdownText(StatusLabel(it.FromStatus), 0), markdownText(StatusLabel(it.ToStatus), 0))
	}
	if it.VulnClass != "" && it.VulnClass != it.Title() {
		fmt.Fprintf(b, "**Class**: %s\n", markdownText(it.VulnClass, 0))
	}
	if a := assetLine(it.Assets, maxAssetsShown); a != "" {
		fmt.Fprintf(b, "**Assets**: %s\n", markdownText(a, 0))
	}
	if it.Summary != "" {
		if s := markdownText(it.Summary, maxSummaryRunes); s != "" {
			fmt.Fprintf(b, "**Summary**: %s\n", s)
		}
	}
	if it.DetailURL != "" {
		fmt.Fprintf(b, "[View details](%s)\n", it.DetailURL)
	}
}
