import type { TFunction } from "i18next";

import { localizedError } from "./errors";

// Only recognize messages owned by ARTEX-InsBhrs. Provider responses remain verbatim.
const messages: Record<string, string> = {
  "Invalid channel type": "notify.runtime.invalidKind",
  "Channel name is required": "notify.runtime.nameMissing",
  "Channel name must not be empty": "notify.runtime.emptyName",
  "Notification channel does not exist": "notify.runtime.notFound",
  "Invalid channel id": "notify.runtime.invalidChannelId",
  "Invalid delivery id": "notify.runtime.invalidDeliveryId",
  "Invalid push mode, options: realtime / digest": "notify.runtime.invalidMode",
  "Rate limit must not be negative": "notify.runtime.negativeRate",
  "The notification configuration response is incomplete, please refresh and try again":
    "notify.runtime.invalidMeta",
  "Demo mode does not send real notifications, please test this in an actual deployment":
    "notify.runtime.demoTest",
  "There is no matching notification record in demo mode": "notify.runtime.demoRecord",
  "missing webhook URL": "notify.runtime.webhookRequired",
  "missing SMTP server address": "notify.runtime.smtpRequired",
  "invalid SMTP port (expected 1-65535)": "notify.runtime.smtpPort",
  "missing sender address": "notify.runtime.senderRequired",
  "at least one recipient address is required": "notify.runtime.recipientRequired",
  "missing bot token": "notify.runtime.botTokenRequired",
  "missing chat ID": "notify.runtime.chatIdRequired",
  "missing target URL": "notify.runtime.targetRequired",
  "the rendered request body template is not valid JSON": "notify.runtime.invalidTemplateJson",
  "missing host name": "notify.runtime.hostRequired",
  "too many redirects": "notify.runtime.redirectLimit",
};
const prefixes: [string, string][] = [
  ["Invalid channel type, options: ", "notify.runtime.kindOptions"],
  ["invalid webhook URL: ", "notify.runtime.webhookInvalid"],
  ["invalid API URL: ", "notify.runtime.apiInvalid"],
  ["invalid target URL: ", "notify.runtime.targetInvalid"],
  ["request body template syntax error: ", "notify.runtime.templateSyntax"],
  ["failed to render the request body template: ", "notify.runtime.templateRender"],
  ["Request body is not valid JSON: ", "notify.runtime.requestJson"],
];
export function notificationError(error: unknown, translate: TFunction): string {
  const value = localizedError(error, translate);
  if (messages[value]) return translate(messages[value]);
  for (const [prefix, key] of prefixes) {
    if (value.startsWith(prefix)) return translate(key, { detail: value.slice(prefix.length) });
  }
  return value;
}
