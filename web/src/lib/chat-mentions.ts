export const mentionKinds = [
  { kind: "task", label: "Task", alias: "task", english: "Task" },
  { kind: "schedule", label: "Schedule", alias: "schedule", english: "Schedule" },
  { kind: "finding", label: "Finding", alias: "finding", english: "Finding" },
  { kind: "asset", label: "Asset", alias: "asset", english: "Asset" },
  { kind: "company", label: "Company", alias: "company", english: "Company" },
  { kind: "endpoint", label: "Endpoint", alias: "api", english: "Endpoint" },
  { kind: "ip", label: "IP", alias: "ip", english: "IP" },
  { kind: "app", label: "Application", alias: "app", english: "Application" },
  { kind: "root_domain", label: "Root domain", alias: "domain", english: "Root domain" },
  { kind: "subdomain", label: "Subdomain", alias: "subdomain", english: "Subdomain" },
  { kind: "service", label: "Service", alias: "service", english: "Service" },
] as const;

// legacyMentionLabels lists the mention labels used before the console became
// English-only, mapped to their canonical kind. They are spelled with \u escapes
// so this source file contains no CJK characters, but they are still accepted:
// drafts and conversation history saved earlier keep resolving.
const legacyMentionLabels: Record<string, readonly string[]> = {
  schedule: ["\u8ba1\u5212\u4efb\u52a1"],
  task: ["\u4efb\u52a1"],
  finding: ["\u6f0f\u6d1e"],
  asset: ["\u8d44\u4ea7"],
  company: ["\u4f01\u4a1e"],
  endpoint: ["\u63a5\u53e3"],
  ip: ["IP"],
  app: ["\u5e94\u7528"],
  root_domain: ["\u57df\u540d"],
  subdomain: ["\u5b50\u57df\u540d"],
  service: ["\u670d\u52a1"],
};

// legacyMentionShortForms lists the shortened labels that also used to resolve
// to a kind inside a mention token.
const legacyMentionShortForms: Record<string, readonly string[]> = {
  schedule: ["\u8ba1\u5212"],
};

export type MentionKind = (typeof mentionKinds)[number]["kind"];
export interface ChatMention {
  kind: MentionKind;
  id: number;
  label: string;
  description: string;
}

// mentionEntry resolves a token prefix to a mention kind, accepting both the
// canonical English kinds and the legacy labels.
function mentionEntry(token: string) {
  return (
    mentionKinds.find((item) => item.kind === token) ??
    mentionKinds.find(
      (item) =>
        (legacyMentionLabels[item.kind] ?? []).includes(token) ||
        (legacyMentionShortForms[item.kind] ?? []).includes(token),
    )
  );
}

export function activeMention(value: string, caret: number) {
  const before = value.slice(0, caret);
  const start = before.lastIndexOf("@");
  if (start < 0 || (start > 0 && /[\w.+/-]/.test(before[start - 1]))) return null;
  const query = before.slice(start + 1);
  if (/[[\]\r\n@]/.test(query) || query.length > 220) return null;
  return { start, end: caret, query };
}

export function mentionSearch(query: string) {
  const text = query.trimStart().toLowerCase();
  const aliases = mentionKinds
    .flatMap((item) =>
      [...new Set([item.label.toLowerCase(), item.alias, item.kind, item.english.toLowerCase(), ...(legacyMentionLabels[item.kind] ?? [])])].map(
        (alias) => ({
          item,
          alias,
        }),
      ),
    )
    .sort((a, b) => b.alias.length - a.alias.length);
  for (const { item, alias } of aliases) {
    if (text === alias || text.startsWith(`${alias} `) || (/[^a-z_ ]/.test(alias) && text.startsWith(alias))) {
      return { kind: item.kind, query: query.trimStart().slice(alias.length).trim(), categories: [] };
    }
  }
  const categories = mentionKinds.filter((item) =>
    [item.label.toLowerCase(), item.alias, item.kind, item.english.toLowerCase(), ...(legacyMentionLabels[item.kind] ?? [])].some((alias) =>
      alias.startsWith(text),
    ),
  );
  return { kind: "" as const, query: query.trim(), categories };
}

export function mentionToken(item: ChatMention) {
  const label = item.label
    .replace(/[[\]]/g, (char) => (char === "[" ? "(" : ")"))
    .replace(/\s+/g, " ")
    .slice(0, 100);
  // Stored message syntax is independent of the selected display language.
  return `@[${item.kind}#${item.id} ${label}]`;
}

export function selectedMentions(value: string, translate?: (key: string) => string) {
  // Keep recognizing legacy Chinese tokens in saved drafts and conversation history.
  return [
    ...value.matchAll(
      /@\[(schedule|task|finding|asset|company|endpoint|ip|app|root_domain|subdomain|service|\u8ba1\u5212\u4efb\u52a1|\u8ba1\u5212|\u4efb\u52a1|\u6f0f\u6d1e|\u8d44\u4ea7|\u4f01\u4a1e|\u63a5\u53e3|IP|\u5e94\u7528|\u57df\u540d|\u5b50\u57df\u540d|\u670d\u52a1)#([0-9]+)(?: ([^\]\r\n]*))?\]/g,
    ),
  ].map((match) => {
    const entry = mentionEntry(match[1]);
    const label = translate ? translate(`mention.${entry?.kind ?? "asset"}`) : (entry?.label ?? match[1]);
    return {
      token: match[0],
      label: `${label} #${match[2]}${match[3] ? ` · ${match[3]}` : ""}`,
      start: match.index,
    };
  });
}
