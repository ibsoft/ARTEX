// The field table of the channels and the parser for the configuration values.
//
// It is split from the page because this part is **data** and not a view: it
// describes which fields every channel has,
// which control each of them needs and the bidirectional conversion between the text
// of the form and the configuration value (JSON).
// With a separate file a new channel only has to touch this place, the page itself
// does not have to change.
// The display names and the descriptions of the channel kinds. They live on the front
// end because they only affect the wording and the backend does not need to know
// them.
export const KIND_LABEL: Record<string, string> = {
  dingtalk: "notify.kinds.dingtalk",
  feishu: "notify.kinds.feishu",
  wecom: "notify.kinds.wecom",
  webhook: "notify.kinds.webhook",
  telegram: "Telegram",
  email: "notify.kinds.email",
};

// The definition of the configuration fields of every channel.
//
// A field table is deliberately kept on the front end instead of letting the backend
// deliver a schema: the backend is only responsible for
// Validate (required/format), while the UI needs the layout and the type of the
// control, and the two are not concerned with the same thing.
// The only coupling point is secret_keys — which fields have to be rendered as a
// password box is given by the backend,
// because only the channel implementation itself knows which values count as
// credentials (for WeCom the whole webhook is a credential,
// while for DingTalk it is only one of the secrets). A missing entry for a new
// channel only leaves the form empty,
// it does not fail silently (the hasFields below points it out).
export type FieldKind = "text" | "password" | "number" | "select" | "textarea" | "switch" | "kv" | "list";
export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[];
}
export const CHANNEL_FIELDS: Record<string, FieldDef[]> = {
  dingtalk: [
    {
      key: "webhook",
      label: "notify.fields.webhook",
      kind: "text",
      placeholder: "https://oapi.dingtalk.com/robot/send?access_token=...",
    },
    {
      key: "secret",
      label: "notify.fields.signingSecret",
      kind: "password",
      help: "notify.fields.dingtalkSecretHelp",
    },
  ],
  feishu: [
    {
      key: "webhook",
      label: "notify.fields.webhook",
      kind: "text",
      placeholder: "https://open.feishu.cn/open-apis/bot/v2/hook/...",
    },
    {
      key: "secret",
      label: "notify.fields.verificationSecret",
      kind: "password",
      help: "notify.fields.feishuSecretHelp",
    },
  ],
  wecom: [
    {
      key: "webhook",
      label: "notify.fields.webhook",
      kind: "text",
      placeholder: "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...",
    },
  ],
  webhook: [
    {
      key: "url",
      label: "notify.fields.targetUrl",
      kind: "text",
      placeholder: "https://your-endpoint.example.com/hook",
    },
    {
      key: "method",
      label: "notify.fields.method",
      kind: "select",
      options: [
        { value: "POST", label: "notify.fields.post" },
        { value: "PUT", label: "notify.fields.put" },
        { value: "PATCH", label: "notify.fields.patch" },
        { value: "GET", label: "notify.fields.get" },
      ],
    },
    { key: "headers", label: "notify.fields.headers", kind: "kv", help: "notify.fields.headersHelp" },
    {
      key: "body_template",
      label: "notify.fields.bodyTemplate",
      kind: "textarea",
      help: "notify.fields.bodyTemplateHelp",
    },
  ],
  telegram: [
    { key: "bot_token", label: "Bot Token", kind: "password", placeholder: "123456:ABC-DEF..." },
    { key: "chat_id", label: "Chat ID", kind: "text", placeholder: "-1001234567890" },
    {
      key: "base_url",
      label: "notify.fields.apiUrl",
      kind: "text",
      placeholder: "https://api.telegram.org",
      help: "notify.fields.apiUrlHelp",
    },
  ],
  email: [
    { key: "host", label: "notify.fields.smtpHost", kind: "text", placeholder: "smtp.example.com" },
    {
      key: "port",
      label: "notify.fields.port",
      kind: "number",
      placeholder: "587",
      help: "notify.fields.portHelp",
    },
    { key: "username", label: "notify.fields.username", kind: "text" },
    { key: "password", label: "notify.fields.password", kind: "password" },
    { key: "from", label: "notify.fields.from", kind: "text", placeholder: "artex-insbhrs@example.com" },
    { key: "to", label: "notify.fields.to", kind: "list", help: "notify.fields.toHelp" },
    { key: "tls", label: "notify.fields.tls", kind: "switch", help: "notify.fields.tlsHelp" },
  ],
};

export const SEVERITY_OPTIONS = [
  { value: "", label: "notify.severity.any" },
  { value: "low", label: "notify.severity.low" },
  { value: "medium", label: "notify.severity.medium" },
  { value: "high", label: "notify.severity.high" },
  { value: "critical", label: "notify.severity.critical" },
];

export type ChannelForm = {
  name: string;
  kind: string;
  mode: "realtime" | "digest";
  enabled: boolean;
  ratePerMin: string;
  config: Record<string, unknown>;
  minSeverity: string;
  includeText: string;
  excludeText: string;
  taskIDsText: string;
  assetIDsText: string;
  onStatusChange: boolean;
};

export const emptyForm = (kind: string): ChannelForm => ({
  name: "",
  kind,
  mode: "realtime",
  enabled: true,
  ratePerMin: "",
  config: {},
  minSeverity: "",
  includeText: "",
  excludeText: "",
  taskIDsText: "",
  assetIDsText: "",
  onStatusChange: false,
});

// parseKV parses a textarea with "one KEY=VALUE per line".
export function parseKV(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t) continue;
    const i = t.indexOf("=");
    if (i > 0) out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}
// parseIDs parses a list of ids separated by commas or whitespace.
export function parseIDs(text: string): number[] {
  return text
    .split(/[\s,\uff0c]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0);
}
// parseKeywords parses a list of keywords separated by lines or commas (a
// vulnerability class name can contain spaces, so it is split by lines or commas).
export function parseKeywords(text: string): string[] {
  return text
    .split(/[\n,\uff0c]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}
