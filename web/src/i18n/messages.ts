import { annualReportMessages } from "./annual-report-messages";
import { annualReportMessagesGr } from "./annual-report-messages.gr";
import { chatUIMessages } from "./chat-ui-messages";
import { chatUIMessagesGr } from "./chat-ui-messages.gr";
import { errorMessages } from "./error-messages";
import { errorMessagesGr } from "./error-messages.gr";
import { findingMessages } from "./finding-messages";
import { findingMessagesGr } from "./finding-messages.gr";
import { inlineEditorMessages } from "./inline-editor-messages";
import { inlineEditorMessagesGr } from "./inline-editor-messages.gr";
import { greekMessages, greekStatuses } from "./messages.gr";
import { notifyMessages } from "./notify-messages";
import { notifyMessagesGr } from "./notify-messages.gr";
import { overviewMessages } from "./overview-messages";
import { overviewMessagesGr } from "./overview-messages.gr";
import { proxyMessages } from "./proxy-messages";
import { proxyMessagesGr } from "./proxy-messages.gr";
import { scheduleMessages } from "./schedule-messages";
import { scheduleMessagesGr } from "./schedule-messages.gr";
import { screenCatalogGr } from "./screen-catalog.gr";
import screenCatalog from "./screen-catalog.json";
import { settingsMessages } from "./settings-messages";
import { settingsMessagesGr } from "./settings-messages.gr";
import { settingsRuntimeMessages } from "./settings-runtime-messages";
import { settingsRuntimeMessagesGr } from "./settings-runtime-messages.gr";
import { taskMessages } from "./task-messages";
import { taskMessagesGr } from "./task-messages.gr";
import { termsMessages } from "./terms";
import { termsMessagesGr } from "./terms.gr";

// The English catalog is the source of truth: every message is authored here
// and every Greek overlay only replaces the keys it provides. A key that has
// no Greek translation falls back to the English string.
export const messages: Record<string, string> = {
  ...(screenCatalog as unknown as Record<string, string>),
  ...termsMessages,
  ...annualReportMessages,
  ...taskMessages,
  ...notifyMessages,
  ...findingMessages,
  ...inlineEditorMessages,
  ...scheduleMessages,
  ...proxyMessages,
  ...chatUIMessages,
  ...errorMessages,
  ...overviewMessages,
  ...settingsMessages,
  ...settingsRuntimeMessages,
  "common.cancel": "Cancel",
  "common.retry": "Retry",
  "common.close": "Close",
  "common.loading": "Loading…",
  "common.search": "Search",
  "common.all": "All",
  "common.other": "Other",
  "common.previous": "Previous page",
  "common.next": "Next page",
  "common.version": "Version",
  "notFound.title": "Page not found.",
  "notFound.description": "The page you are looking for could not be found.",
  "notFound.back": "Go back home",
  "meta.title": "ARTEX-InsBhrs — Autonomous Pentesting Console",
  "meta.description": "An LLM-powered autonomous penetration testing console",
  "language.label": "Language",
  "language.change": "Change language",
  "nav.features": "Features",
  "nav.system": "System",
  "nav.dashboard": "Dashboard",
  "nav.chat": "Chat",
  "nav.tasks": "Tasks",
  "nav.schedules": "Schedules",
  "nav.findings": "Findings",
  "nav.traffic": "Traffic",
  "nav.repeater": "Repeater",
  "nav.commands": "Tool executions",
  "nav.llm-records": "LLM recordings",
  "nav.assets": "Assets",
  "nav.sync": "Asset sync",
  "nav.workspace": "Workspace",
  "nav.llm": "LLM",
  "nav.agents": "Agents",
  "nav.mcp": "MCP",
  "nav.skills": "Skills",
  "nav.tools": "Tools",
  "nav.notify": "Notifications",
  "nav.intercept": "Interception rules",
  "nav.asset-intercept": "Asset interception",
  "nav.approvals": "Approval history",
  "nav.sandbox": "Sandbox",
  "nav.proxy": "Proxy & Egress",
  "nav.logs": "Logs",
  "nav.settings": "Settings",
  "search.placeholder": "Search pages and features…",
  "search.empty": "No results found",
  "account.changePassword": "Change password",
  "account.logout": "Sign out",
  "account.currentPassword": "Current password",
  "account.newPassword": "New password",
  "account.confirmNewPassword": "Confirm new password",
  "account.passwordRequired": "Enter your current and new passwords",
  "account.passwordMismatch": "The new passwords do not match",
  "account.passwordChanged": "Password changed",
  "account.changing": "Changing…",
  "account.confirmChange": "Confirm change",
  "account.usernameFixed": "The username is",
  "account.tokenNotice": ". Enter your current password to verify your identity. Existing sign-in tokens remain valid until they expire.",
  "account.changeFailed": "Could not change password: {{message}}",
  "auth.backendUnavailable": "Unable to connect to the backend service",
  "auth.agreementRequired": "Read and accept the Terms of Use first",
  "auth.invalidCredentials": "Incorrect username or password",
  "auth.checking": "Checking sign-in status…",
  "auth.login": "Sign in",
  "auth.welcome": "Welcome back. Enter your password to continue using ARTEX-InsBhrs.",
  "auth.username": "Username",
  "auth.password": "Password",
  "auth.enterPassword": "Enter your password",
  "auth.agreePrefix": "I have read and accept the",
  "auth.termsLink": "Terms of Use",
  "auth.signingIn": "Signing in…",
  "auth.passwordMismatch": "The passwords do not match",
  "auth.passwordMin": "Use at least 8 characters",
  "auth.initFailed": "Setup failed",
  "auth.statusUnknown": "Unable to determine setup status",
  "auth.initPassword": "Set up your password",
  "auth.setupUnavailable": "The backend or database is temporarily unavailable. Setup is disabled to protect any existing password. Restore the service and try again.",
  "auth.setupWelcome": "Welcome to ARTEX-InsBhrs. Set a sign-in password with at least 8 characters.",
  "auth.minPlaceholder": "At least 8 characters",
  "auth.confirmPassword": "Confirm password",
  "auth.reenterPassword": "Enter your password again",
  "auth.saving": "Saving…",
  "auth.setupAndLogin": "Set password and sign in",
  "mention.task": "Task",
  "mention.schedule": "Schedule",
  "mention.finding": "Finding",
  "mention.asset": "Asset",
  "mention.company": "Company",
  "mention.endpoint": "Endpoint",
  "mention.ip": "IP",
  "mention.app": "Application",
  "mention.root_domain": "Root domain",
  "mention.subdomain": "Subdomain",
  "mention.service": "Service",
  "mention.messageLabel": "Message; type @ to reference a record",
  "mention.chooseRecord": "Choose a record to reference",
  "mention.chooseType": "Choose a reference type",
  "mention.searchType": "Search {{kind}}",
  "mention.allRecords": "all records",
  "mention.keyboard": "↑↓ select · Enter confirm · Esc close",
  "mention.candidates": "Reference suggestions",
  "mention.searching": "Searching…",
  "mention.searchFailed": "Search failed: {{error}}. Edit the query to retry.",
  "mention.empty": "No records found. Try another name, address or ID.",
  "mention.loadingMore": "Loading more…",
  "mention.retryPage": "Loading failed. Click to retry.",
  "mention.more": "Showing {{count}} records. Scroll down for more.",
  "mention.more_one": "Showing {{count}} record. Scroll down for more.",
  "mention.more_other": "Showing {{count}} records. Scroll down for more.",
  "mention.all": "Showing all {{count}} records",
  "mention.all_one": "Showing {{count}} record",
  "mention.all_other": "Showing all {{count}} records",
  "mention.searchHelp": "Search records by name, address or ID",
  "mention.remove": "Remove reference {{label}}",
  "mention.limit": "Latest details are loaded when sent · Up to 10 references",
  "pagination.perPage": "per page",
  "pagination.range": "{{from}}–{{to}} of {{total}} records",
  "pagination.range_one": "{{from}}–{{to}} of {{total}} record",
  "pagination.range_other": "{{from}}–{{to}} of {{total}} records",
  "pagination.empty": "0 records",
  "date.select": "Select date",
  "date.clear": "Clear date",
  "date.placeholder": "Year / Month / Day",
  "date.unboundedStart": "No start date",
  "date.unboundedEnd": "No end date",
  "date.filter": "Date filter",
  "date.filterLabel": "Filter by date",
  "date.filterTitle": "Filter by discovery time",
  "date.filterHelp": "Choose dates and times. Both endpoints are included.",
  "date.startTime": "Start time",
  "date.endTime": "End time",
  "date.startDate": "Start date",
  "date.endDate": "End date",
  "date.startHourMinute": "Start time",
  "date.endHourMinute": "End time",
  "date.clearFilter": "Clear date filter",
  "time.select": "Select time",
  "time.hour": "Hour",
  "time.minute": "Minute",
  "time.hourLabel": "{{label}} hour",
  "time.minuteLabel": "{{label}} minute",
  "time.clearEnd": "Clear end time",
  "time.noEnd": "No end time",
  "clock.current": "Current time",
  "clock.local": "Current local time",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.system": "System",
  "theme.cycle": "Current theme: {{theme}}. Click to cycle themes.",
  "layout.preferences": "Preferences",
  "layout.description": "Customize your console layout and appearance.",
  "layout.preset": "Theme preset",
  "layout.fonts": "Fonts",
  "layout.selectFont": "Select font",
  "layout.themeMode": "Theme mode",
  "layout.pageLayout": "Page layout",
  "layout.centered": "Centered",
  "layout.fullWidth": "Full width",
  "layout.navbar": "Navbar behavior",
  "layout.sticky": "Sticky",
  "layout.scroll": "Scroll",
  "layout.sidebarStyle": "Sidebar style",
  "layout.inset": "Inset",
  "layout.sidebar": "Sidebar",
  "layout.floating": "Floating",
  "layout.collapse": "Sidebar collapse mode",
  "layout.icon": "Icons",
  "layout.offcanvas": "Off-canvas",
  "layout.restore": "Restore defaults",
  "ui.previousSlide": "Previous slide",
  "ui.nextSlide": "Next slide",
  "ui.mobileSidebar": "Mobile sidebar",
  "ui.toggleSidebar": "Toggle sidebar",
  "ui.morePages": "More pages",
  "ui.commandTitle": "Search pages and features",
  "ui.commandDescription": "Type a keyword to search available pages and features.",
  "ui.sortDescending": "Sort {{label}} in descending order",
  "ui.sortActive": "{{label}} is sorted {{direction}}. Click to reverse the order.",
  "ui.ascending": "ascending",
  "ui.descending": "descending",
  "llm.maxTokensFieldHint.gemini": "Only configurable for the openai format. Gemini uses maxOutputTokens.",
  "findingsCleanup.button": "One-click cleanup",
  "findingsCleanup.title": "Clean up historical findings",
  "findingsCleanup.description": "Permanently delete matching findings along with their originating exploration nodes, retest records, and case memberships. This action cannot be undone.",
  "findingsCleanup.scopeLabel": "Cleanup scope",
  "findingsCleanup.scopeFiltered": "Current filter results ({{count}})",
  "findingsCleanup.scopeSelected": "Selected findings ({{count}})",
  "findingsCleanup.scopeAll": "All historical findings",
  "findingsCleanup.confirm": "Confirm cleanup",
  "findingsCleanup.cleaning": "Cleaning up…",
  "findingsCleanup.success": "Deleted {{count}} finding(s)",
  "findingsCleanup.empty": "No matching findings to delete",
  "findingsCleanup.failed": "Cleanup failed: {{message}}",
  "findingsAutoMerge.button": "AI auto-merge",
  "findingsAutoMerge.running": "Submitting…",
  "findingsAutoMerge.started": "Started AI auto-merge for {{count}} task(s); AI will judge and merge automatically",
  "findingsAutoMerge.startedWithSkipped": "Started AI auto-merge for {{count}} task(s); {{skipped}} task(s) already running",
  "findingsAutoMerge.empty": "No findings eligible for AI auto-merge (at least 2 findings per task required)",
  "findingsAutoMerge.failed": "Failed to start AI auto-merge: {{message}}",
  "traffic.source": "Source",
  "traffic.scopeAll": "All sources",
  "traffic.scopeTask": "Task",
  "traffic.scopeSession": "Chat",
  "traffic.ownerPlaceholder": "Owner ID (task/chat)…",
  "traffic.containerPlaceholder": "Container ID…",
  "traffic.sourceTask": "Task #{{id}}",
  "traffic.sourceSession": "Chat {{id}}",
  "traffic.sourceHost": "Host",
} satisfies Record<string, string>;

const statuses: Record<string, readonly (readonly [string, string])[]> = {
  intent: [
    ["open",  "Unclaimed"],
    ["running",  "Running"],
    ["paused",  "Paused"],
    ["done",  "Completed"],
    ["blocked",  "Execution error"],
    ["exhausted",  "Budget exhausted"],
    ["stopped",  "Stopped"],
    ["deleted",  "Deleted"],
  ],
  task: [
    ["created",  "Created"],
    ["queued",  "Queued"],
    ["running",  "Running"],
    ["paused",  "Paused"],
    ["done",  "Completed"],
    ["failed",  "Failed"],
    ["timeout",  "Timed out"],
  ],
  severity: [
    ["critical",  "Critical"],
    ["high",  "High"],
    ["medium",  "Medium"],
    ["low",  "Low"],
  ],
  finding: [
    ["pending",  "Pending"],
    ["in_progress",  "In progress"],
    ["confirmed",  "Confirmed"],
    ["resolved",  "Resolved"],
    ["fixed",  "Fixed"],
    ["false_positive",  "False positive"],
    ["ignored",  "Ignored"],
    ["duplicate",  "Duplicate"],
    ["risk_accepted",  "Risk accepted"],
  ],
  engine: [
    ["exploring",  "Exploring"],
    ["paused",  "Paused"],
    ["stalled",  "Stalled"],
    ["idle",  "Idle"],
  ],
  goal: [
    ["open",  "In progress"],
    ["met",  "Met"],
    ["abandoned",  "Abandoned"],
  ],
  audit: [
    ["allow",  "Allowed"],
    ["block",  "Blocked"],
  ],
  node: [
    ["observed",  "Observed"],
    ["confirmed",  "Confirmed"],
    ["tombstoned",  "Discarded"],
  ],
  delivery: [
    ["pending",  "Pending"],
    ["sending",  "Sending"],
    ["sent",  "Delivered"],
    ["failed",  "Failed"],
    ["skipped",  "Skipped"],
  ],
  intelligence: [
    ["credential",  "Credential"],
    ["lead",  "Lead"],
    ["sensitive_data",  "Sensitive data"],
  ],
};

// A key whose Greek value is still empty falls back to the English string, so
// an incomplete overlay degrades to English instead of showing a blank label.
function translated(source: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(source).filter(([, value]) => value.trim() !== ""));
}

// The Greek catalog is an overlay: it starts from the English messages and is
// then patched with the Greek translations.
const greek: Record<string, string> = {
  ...messages,
  ...translated(screenCatalogGr),
  ...translated(termsMessagesGr),
  ...translated(annualReportMessagesGr),
  ...translated(taskMessagesGr),
  ...translated(notifyMessagesGr),
  ...translated(findingMessagesGr),
  ...translated(inlineEditorMessagesGr),
  ...translated(scheduleMessagesGr),
  ...translated(proxyMessagesGr),
  ...translated(chatUIMessagesGr),
  ...translated(errorMessagesGr),
  ...translated(overviewMessagesGr),
  ...translated(settingsMessagesGr),
  ...translated(settingsRuntimeMessagesGr),
  ...translated(greekMessages),
};

export const resources = {
  en: { translation: { ...messages } },
  gr: { translation: greek },
};

for (const [domain, entries] of Object.entries(statuses)) {
  for (const [value, en] of entries) {
    resources.en.translation[`status.${domain}.${value}`] = en;
  }
}

for (const [domain, entries] of Object.entries(greekStatuses)) {
  for (const [value, gr] of entries) {
    resources.gr.translation[`status.${domain}.${value}`] = gr;
  }
}
