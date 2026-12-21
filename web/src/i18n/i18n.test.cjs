const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const ts = require("typescript");

// The sandbox navigator, so the locale detection can be exercised.
let sandboxNavigator;

function loadSource(file, cache = new Map()) {
  const filename = path.resolve(__dirname, file);
  if (filename.endsWith(".json")) return { default: JSON.parse(fs.readFileSync(filename, "utf8")) };
  if (cache.has(filename)) return cache.get(filename);
  const exports = {};
  cache.set(filename, exports);
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(
    compiled,
    {
      exports,
      Error,
      get navigator() {
        return sandboxNavigator;
      },
      require: (id) =>
        id.startsWith("@/")
          ? loadSource(path.resolve(__dirname, "..", `${id.slice(2)}.ts`), cache)
          : id.startsWith(".")
            ? loadSource(path.resolve(path.dirname(filename), id.endsWith(".json") ? id : `${id}.ts`), cache)
            : require(id),
    },
    { filename },
  );
  return exports;
}

const { createAppI18n } = loadSource("instance.ts");
const { resources } = loadSource("messages.ts");
const { localizedError } = loadSource("errors.ts");
const { matchesSettingsQuery } = loadSource("settings-search.ts");
const { useLiveTranslation } = loadSource("use-live-translation.ts");

test("the translation resources are complete and preserve the interpolation parameters", () => {
  assert.deepEqual(Object.keys(resources), ["en", "gr"]);
  for (const key of Object.keys(resources.en.translation)) {
    const english = resources.en.translation[key];
    assert.ok(english.trim(), key);
    assert.doesNotMatch(english, /[\u3400-\u9fff]/u, key);
  }
});

test("the Greek bundle keeps every key of the English catalog", () => {
  for (const key of Object.keys(resources.en.translation)) {
    assert.ok(key in resources.gr.translation, key);
  }
});

test("the Greek translations keep the interpolation parameters of the English ones", () => {
  const params = (text) => [...text.matchAll(/\{\{(.*?)\}\}/g)].map((m) => m[1]).sort();
  for (const [key, greek] of Object.entries(resources.gr.translation)) {
    const english = resources.en.translation[key];
    if (!english || greek === english) continue;
    assert.deepEqual(params(greek), params(english), key);
  }
});

test("the instances start in English and remain isolated", async () => {
  const first = createAppI18n();
  const second = createAppI18n();
  assert.equal(first.t("auth.login"), "Sign in");
  assert.equal(second.t("auth.login"), "Sign in");
  assert.equal(first.t("mention.searchType", { kind: "Endpoint" }), "Search Endpoint");
  assert.equal(first.t("pagination.range", { from: 1, to: 10, total: 23 }), "1–10 of 23 records");
  assert.equal(first.t("pagination.range", { from: 1, to: 1, total: 1, count: 1 }), "1–1 of 1 record");
  assert.equal(first.t("mention.all", { count: 1 }), "Showing 1 record");
  assert.equal(first.resolvedLanguage, "en");
});

test("the console is English by default with Greek as the second locale", () => {
  const config = loadSource("config.ts");
  assert.equal(config.DEFAULT_LOCALE, "en");
  assert.deepEqual([...config.SUPPORTED_LOCALES], ["en", "gr"]);
  assert.equal(config.LOCALE_LABELS.en, "English");
  assert.equal(config.LOCALE_LABELS.gr, "Ελληνικά");
});

test("the stored locale value resolves to a supported locale", () => {
  const config = loadSource("config.ts");
  for (const value of ["gr", "gr-GR", "GR", "el", "el-GR"]) assert.equal(config.resolveLocale(value), "gr");
  for (const value of [undefined, null, "", "en", "en-GB", "fr", "corrupted"]) {
    assert.equal(config.resolveLocale(value), "en");
  }
});

test("the document language uses the standard BCP 47 tag of the locale", () => {
  const config = loadSource("config.ts");
  assert.equal(config.HTML_LANG.en, "en");
  // The internal key is "gr" but the document language is the standard "el".
  assert.equal(config.HTML_LANG.gr, "el");
});

test("the browser locale is detected only for Greek", () => {
  const config = loadSource("config.ts");
  const original = sandboxNavigator;
  try {
    const withLanguages = (languages) => {
      sandboxNavigator = { languages, language: languages[0] };
    };
    withLanguages(["el-GR", "en-US"]);
    assert.equal(config.detectLocale(), "gr");
    withLanguages(["gr-GR", "en-US"]);
    assert.equal(config.detectLocale(), "gr");
    withLanguages(["en-GB", "en-US"]);
    assert.equal(config.detectLocale(), "en");
    withLanguages(["fr-FR"]);
    assert.equal(config.detectLocale(), "en");
  } finally {
    sandboxNavigator = original;
  }
});

test("switching to Greek resolves the Greek strings and falls back to English", async () => {
  const i18n = createAppI18n();
  await i18n.changeLanguage("gr");
  assert.equal(i18n.resolvedLanguage, "gr");
  const greek = i18n.t("common.cancel");
  assert.ok(greek.trim());
  assert.notEqual(greek, "Cancel");
  // A key without a Greek translation falls back to the English string.
  const englishOnly = Object.keys(resources.en.translation).find(
    (key) => resources.gr.translation[key] === resources.en.translation[key],
  );
  assert.ok(englishOnly, "expected at least one key without a Greek translation");
  assert.equal(i18n.t(englishOnly), resources.en.translation[englishOnly]);
  await i18n.changeLanguage("en");
  assert.equal(i18n.t("common.cancel"), "Cancel");
});

test("the localized error text keeps the raw server details as the fallback", async () => {
  const i18n = createAppI18n();
  const raw = "original server detail";
  assert.equal(localizedError(raw, i18n.t.bind(i18n)), raw);
  assert.equal(localizedError("auth.passwordMismatch", i18n.t.bind(i18n)), "The passwords do not match");
  const structured = Object.assign(new Error("the password needs at least 8 characters"), {
    code: "password_too_short",
    params: { min: 8 },
  });
  assert.equal(localizedError(structured, i18n.t.bind(i18n)), "Password must contain at least 8 characters");
  structured.code = "future_error";
  assert.equal(localizedError(structured, i18n.t.bind(i18n)), "the password needs at least 8 characters");
});

test("the settings search matches the English keywords", async () => {
  const i18n = createAppI18n();
  for (const query of ["SCREENSHOTS", "  OpSec  "]) {
    assert.ok(matchesSettingsQuery(i18n, "settings.keywords.browserSecurity", query), query);
  }
  assert.ok(matchesSettingsQuery(i18n, "settings.keywords.globalProxy", "reconnection"));
  assert.equal(matchesSettingsQuery(i18n, "settings.keywords.python", "screenshots"), false);
  assert.ok(matchesSettingsQuery(i18n, "settings.keywords.python", "  "));
});

test("the settings translation callbacks read the active provider", async () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const { I18nextProvider } = require("react-i18next");
  const i18n = createAppI18n();
  let callback;
  function Probe() {
    callback = useLiveTranslation().liveT;
    return React.createElement("span", null, callback("settings.category.system"));
  }
  assert.equal(
    renderToStaticMarkup(React.createElement(I18nextProvider, { i18n }, React.createElement(Probe))),
    "<span>System and account</span>",
  );
  assert.equal(callback("settings.category.system"), "System and account");
  assert.equal(callback("settings.workerTotal", { count: 1 }), "Total: 1 Worker session");
  assert.equal(callback("settings.workerTotal", { count: 3 }), "Total: 3 Worker sessions");
  assert.equal(callback("settings.failureCount", { count: 1 }), "1 failure");
});

test("the migrated pages reference existing keys and contain no hardcoded display text", () => {
  const root = path.resolve(__dirname, "..");
  const files = [
    "app/(main)/system/settings/page.tsx",
    "app/(main)/chat/page.tsx",
    "app/(main)/function/schedules/page.tsx",
    "app/(main)/function/schedules/_components/month-swimlane-view.tsx",
    "components/remark-editor.tsx",
    "app/(main)/function/tasks/page.tsx",
    "components/task-template-controls.tsx",
    "components/task-llm-profile-chain.tsx",
    "app/(main)/system/notify/page.tsx",
    "app/(main)/system/notify/_components/channel-form.tsx",
    "app/(main)/system/notify/_components/channel-fields.ts",
    "app/(main)/system/notify/_components/delivery-list.tsx",
    "app/(main)/system/notify/_components/stat-tile.tsx",
    "lib/schedule-display.ts",
    "components/side-question-workspace.tsx",
    "components/transcript.tsx",
    "components/todo-popover.tsx",
    "components/approval-execution-focus.tsx",
    "hooks/use-side-questions.ts",
    "app/(main)/dashboard/page.tsx",
    "app/(main)/dashboard/_components/environment-lifecycle-row.tsx",
    "app/(main)/system/settings/_components/backup-card.tsx",
    "app/(main)/system/settings/_components/basic-auth-card.tsx",
    "app/(main)/system/settings/_components/update-card.tsx",
    "app/(main)/_components/egress-ip-banner.tsx",
  ];
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node) => {
      // Upload manifests are Agent-facing protocol text, outside UI translation.
      if (ts.isFunctionDeclaration(node) && node.name?.text === "appendUploads") return;
      if (ts.isVariableDeclaration(node) && node.name.getText(tree) === "UPLOAD_MARKER") return;
      if (
        ts.isCallExpression(node) &&
        ["t", "liveT", "translate"].includes(node.expression.getText(tree)) &&
        ts.isStringLiteral(node.arguments[0])
      ) {
        assert.ok(
          Object.hasOwn(resources.en.translation, node.arguments[0].text) ||
            Object.hasOwn(resources.en.translation, `${node.arguments[0].text}_other`),
          `${file}: ${node.arguments[0].text}`,
        );
      }
      if (ts.isStringLiteral(node) && /^(taskUI|schedule|notify)\./.test(node.text)) {
        assert.ok(
          Object.hasOwn(resources.en.translation, node.text) ||
            Object.hasOwn(resources.en.translation, `${node.text}_other`),
          `${file}: ${node.text}`,
        );
      }
      if (ts.isJsxText(node) || ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        assert.equal(/[\u3400-\u9fff]/u.test(node.text), false, `${file}: ${node.text.trim()}`);
      }
      ts.forEachChild(node, visit);
    };
    visit(tree);
  }
});

test("overview and conversation counts use English singular and plural forms", async () => {
  const i18n = createAppI18n();
  await i18n.changeLanguage("en");
  for (const [key, singular, plural] of [
    ["overview.taskCount", "1 task", "2 tasks"],
    ["overview.rounds", "1 turn", "2 turns"],
    ["overview.conversationsDeleted", "Deleted 1 conversation", "Deleted 2 conversations"],
    ["overview.deleteSelected", "Delete 1 selected conversation?", "Delete 2 selected conversations?"],
    ["chatUI.recentExchanges", "1 recent exchange verbatim", "2 recent exchanges verbatim"],
  ]) {
    assert.equal(i18n.t(key, { count: 1 }), singular);
    assert.equal(i18n.t(key, { count: 2 }), plural);
  }
  assert.equal(i18n.t("overview.deleteConversation", { title: "the user name" }), "Delete conversation “the user name”?");
});

test("the lifecycle translations keep a stable identity while the render translations follow the active locale", async () => {
  const i18n = createAppI18n();
  let memo;
  let memoDependencies;
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, "use-live-translation.ts"), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const config = loadSource("config.ts");
  vm.runInNewContext(source, {
    exports,
    require: (id) => {
      if (id === "react")
        return {
          useMemo: (factory, dependencies) => {
            if (!memoDependencies || dependencies.some((value, index) => value !== memoDependencies[index])) {
              memo = factory();
              memoDependencies = dependencies;
            }
            return memo;
          },
        };
      if (id === "react-i18next") return { useTranslation: () => ({ i18n, t: i18n.getFixedT(i18n.language) }) };
      if (id === "./config") return config;
      throw new Error(`Unexpected dependency: ${id}`);
    },
  });
  const first = exports.useLiveTranslation();
  assert.equal(first.t("settings.category.system"), "System and account");
  assert.equal(first.locale, "en");
  const second = exports.useLiveTranslation();
  assert.equal(second.t("settings.category.system"), "System and account");
  // Switching languages does not retrigger effects that populate editable fields.
  assert.equal(second.liveT, first.liveT);
  assert.equal(first.liveT("settings.category.system"), "System and account");
  // The Greek locale resolves the Greek strings through the same hook.
  await i18n.changeLanguage("gr");
  const third = exports.useLiveTranslation();
  assert.equal(third.locale, "gr");
  assert.equal(third.isEn, false);
  assert.equal(third.t("settings.category.system"), "Σύστημα και λογαριασμός");
  assert.equal(third.liveT, first.liveT);
  await i18n.changeLanguage("en");
});

test("the execution labels do not translate the cached commands or the tool output", async () => {
  const { formatToolDetail, toolInputText } = loadSource("../lib/execution-display.ts");
  const i18n = createAppI18n();
  const command = 'printf "user input"';
  const output = "raw tool output\nthe AI output is kept verbatim";
  const parts = [
    { kind: "command", text: JSON.stringify({ command, description: "the raw description" }) },
    { kind: "output", text: output },
  ];
  assert.equal(
    formatToolDetail(parts, "Bash", false, i18n.t.bind(i18n)),
    `[Command]\n${command}\n\n[Output ✓]\n${output}`,
  );
  await i18n.changeLanguage("en");
  assert.equal(
    formatToolDetail(parts, "Bash", false, i18n.t.bind(i18n)),
    `[Command]\n${command}\n\n[Output ✓]\n${output}`,
  );
  assert.equal(toolInputText("Bash", '{"command":"echo h\u00e9llo'), "echo h\u00e9llo");
  assert.equal(toolInputText("Read", parts[0].text), parts[0].text);
  assert.equal(
    formatToolDetail([{ kind: "output", text: "", failed: true }], "Bash", true, i18n.t.bind(i18n)),
    "[Output ✕]\n(Could not load)",
  );
});

test("the schedule windows, counts and stored system messages are rendered in English", async () => {
  const { scheduleDisplay } = loadSource("../lib/schedule-display.ts");
  const i18n = createAppI18n();
  const weekly = {
    schedule_type: "weekly",
    weekdays: [1, 6],
    start_time: "18:00:00",
    end_time: "06:00:00",
    status: "running",
    timezone_mode: "beijing",
  };
  const en = scheduleDisplay(i18n.getFixedT("en"), "en");
  assert.match(en.periodLabel(weekly), /Weekly.*Mon.*Sat/);
  assert.equal(en.endLabel(weekly), "06:00 (next day)");
  assert.equal(en.windowLabel({ ...weekly, end_time: "" }), "Runs continuously from 18:00");
  assert.equal(en.statusText(weekly), "Active");
  assert.equal(en.historyActionText("resume"), "Task resumed");
  assert.equal(en.historyActionText("future-action"), "Status changed");
  assert.equal(en.timezoneLabel(weekly), "Beijing time (UTC+8)");
  assert.equal(en.formatDateValue("2026-11-10"), "November 10, 2026");
  assert.equal(en.formatDateValue("invalid-date"), "invalid-date");
  assert.equal(
    en.endLabel({ ...weekly, schedule_type: "once", run_date: "2026-11-10", end_date: "2026-11-11", end_time: "" }),
    "November 11, 2026 24:00",
  );
  assert.equal(en.nextWindowLabel("2026-11-10T10:00:00Z", "Asia/Shanghai"), "11/10/2026, 18:00");
  assert.equal(en.nextWindowLabel("2026-11-10T10:00:00Z", "invalid-zone"), en.formatTime("2026-11-10T10:00:00Z"));
  assert.equal(en.scheduleErrorText("Manual run now"), "Manually started immediately");
  assert.equal(
    en.scheduleErrorText("Task #42 has ended and cannot run immediately"),
    "Task #42 has ended and cannot run immediately",
  );
  assert.equal(
    en.scheduleErrorText("Task #42: Failed to read the task state; Task #43: Manual pause takes precedence"),
    "Task #42: Could not read task state; Task #43: Manual pause takes priority",
  );
  const original = "the plan and the remark of the user, it contains start_time";
  assert.equal(en.scheduleErrorText(original), original);
  assert.equal(en.scheduleErrorText("Task #42：unknown original detail"), "Task #42: unknown original detail");
  assert.equal(
    en.scheduleErrorText("No available nodes in the proxy pool; add and enable nodes in the proxy settings first"),
    "No available nodes in the proxy pool. Add and enable a node in Proxy Settings first.",
  );
  const proxyErr = Object.assign(new Error("No available nodes in the proxy pool; add and enable nodes in the proxy settings first"), {
    code: "proxy_pool_no_available_nodes",
  });
  assert.equal(
    localizedError(proxyErr, i18n.t.bind(i18n)),
    "No available nodes in the proxy pool. Add and enable a node in Proxy Settings first.",
  );
  for (const [key, singular, plural] of [
    ["schedule.started", "Started 1 task immediately", "Started 2 tasks immediately"],
    ["schedule.deleted", "Deleted 1 schedule", "Deleted 2 schedules"],
    ["schedule.confirmBulkDelete", "Delete 1 selected schedule?", "Delete 2 selected schedules?"],
    ["schedule.recentRecords", "Latest 1 record", "Latest 2 records"],
  ]) {
    assert.equal(i18n.t(key, { count: 1 }), singular);
    assert.equal(i18n.t(key, { count: 2 }), plural);
  }
  assert.equal(i18n.t("inlineEditor.fieldLabel", { field: "Notes", label: "the user plan" }), "Notes for the user plan");
});

test("notification fields and filters translate without changing API values or template syntax", async () => {
  const { CHANNEL_FIELDS, SEVERITY_OPTIONS, KIND_LABEL, parseKV, parseIDs, parseKeywords } = loadSource(
    "../app/(main)/system/notify/_components/channel-fields.ts",
  );
  const { notificationError } = loadSource("notify-runtime.ts");
  const i18n = createAppI18n();
  await i18n.changeLanguage("en");
  const translate = i18n.t.bind(i18n);
  for (const key of Object.values(KIND_LABEL)) assert.ok(!/[\u3400-\u9fff]/u.test(translate(key)));
  for (const field of Object.values(CHANNEL_FIELDS).flat()) {
    assert.ok(!/[\u3400-\u9fff]/u.test(translate(field.label)));
    if (field.help) assert.ok(Object.hasOwn(resources.en.translation, field.help), field.help);
    for (const option of field.options ?? [])
      assert.ok(Object.hasOwn(resources.en.translation, option.label), option.label);
  }
  for (const option of SEVERITY_OPTIONS) assert.ok(Object.hasOwn(resources.en.translation, option.label));
  assert.equal(translate(KIND_LABEL.dingtalk), "DingTalk");
  assert.equal(
    translate(CHANNEL_FIELDS.email.find((field) => field.key === "password").label),
    "Password / app password",
  );
  const method = CHANNEL_FIELDS.webhook.find((field) => field.key === "method");
  assert.equal(method.options[0].value, "POST");
  assert.equal(translate(method.options[0].label), "POST (with body)");
  const help = translate("notify.fields.bodyTemplateHelp", {
    variables: "{{.Title}} {{.Batch}} {{.Count}} {{.HomeURL}} {{.SentAt}}",
    fields: ".Name/.VulnClass/.Severity/.Summary/.Assets/.DetailURL/.StatusLabel",
    jsonExample: "{{json .Xxx}}",
    rawExample: "{{.Xxx}}",
  });
  assert.ok(help.includes("{{.Title}}"));
  assert.ok(help.includes("{{json .Xxx}} instead of {{.Xxx}}"));
  assert.equal(notificationError(new Error("missing webhook URL"), translate), "Webhook URL is required");
  assert.equal(
    notificationError(new Error("Demo mode does not send real notifications, please test this in an actual deployment"), translate),
    "Demo mode does not send notifications. Test this channel in a deployed instance.",
  );
  assert.equal(
    notificationError(new Error("invalid webhook URL: the raw error"), translate),
    "Invalid webhook URL: the raw error",
  );
  assert.equal(notificationError(new Error("the raw third-party response"), translate), "the raw third-party response");
  assert.equal(
    JSON.stringify(parseKV("Authorization=Bearer abc\nX-Test=the raw value")),
    JSON.stringify({ Authorization: "Bearer abc", "X-Test": "the raw value" }),
  );
  assert.equal(JSON.stringify(parseIDs("1，2 3")), "[1,2,3]");
  assert.equal(
    JSON.stringify(parseKeywords("SQL injection\nCommand execution")),
    JSON.stringify(["SQL injection", "Command execution"]),
  );
  for (const [key, singular, plural] of [
    ["notify.tasks", "1 task", "2 tasks"],
    ["notify.assets", "1 asset", "2 assets"],
    ["notify.minutes", "1 minute", "2 minutes"],
    ["notify.includeWords", "Type matches 1 keyword", "Type matches 2 keywords"],
    ["notify.total", "1 record", "2 records"],
  ]) {
    assert.equal(translate(key, { count: 1 }), singular);
    assert.equal(translate(key, { count: 2 }), plural);
  }
});

test("the task summaries, archive eligibility and category scope labels work without altering the user content", async () => {
  const filename = path.resolve(__dirname, "../app/(main)/function/tasks/page.tsx");
  const source = fs.readFileSync(filename, "utf8");
  const tree = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names = [
    "deleteDetails",
    "deleteSummary",
    "archiveBlockReason",
    "archiveStateLabel",
    "formatArchiveBytes",
    "archiveCompressionLabel",
    "companyScopeSummary",
  ];
  const declarations = tree.statements.filter(
    (node) =>
      (ts.isFunctionDeclaration(node) && names.includes(node.name?.text)) ||
      (ts.isVariableStatement(node) &&
        node.declarationList.declarations.some((declaration) =>
          ["ARCHIVABLE_STATUSES", "COMPANY_SCOPE_LABELS"].includes(declaration.name.getText(tree)),
        )),
  );
  const helpers = vm.runInNewContext(
    ts.transpileModule(declarations.map((node) => node.getText(tree)).join("\n") + `\n;({${names.join(",")}})`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText,
  );
  const i18n = createAppI18n();
  const translate = i18n.t.bind(i18n);
  const counts = {
    assets_deleted: 1,
    assets_detached: 2,
    traffic_deleted: 0,
    files_deleted: false,
    findings_deleted: 1,
    llm_records_deleted: 0,
  };
  assert.match(helpers.deleteSummary(counts, translate), /Task deleted.*Deleted 1 asset/);
  await i18n.changeLanguage("en");
  assert.equal(
    helpers.deleteSummary(counts, translate),
    "Task deleted (Deleted 1 asset, Unlinked 2 shared assets, Deleted 1 finding)",
  );
  assert.equal(helpers.archiveBlockReason({ status: "queued", queued: true }, translate), "Pause queued tasks first");
  assert.equal(helpers.archiveBlockReason({ status: "running" }, translate), "Pause active or unfinished tasks first");
  assert.equal(helpers.archiveBlockReason({ status: "done" }, translate), "");
  assert.match(helpers.archiveBlockReason({ status: "done", archive_blocked_by_task_id: 42 }, translate), /Task #42/);
  assert.equal(helpers.archiveStateLabel("restore_queued", translate), "Queued for restoration");
  assert.equal(
    helpers.archiveCompressionLabel({ original_size: 2048, compressed_size: 1024 }, translate),
    "1.0 KB · 50% saved",
  );
  const company = {
    scope: [
      { kind: "domain", raw: "the-user.example.com" },
      { kind: "keyword", raw: "the user keyword" },
    ],
  };
  assert.equal(
    helpers.companyScopeSummary(company, translate),
    "Domain: the-user.example.com · Keyword: the user keyword",
  );
  assert.equal(translate("taskUI.confirmDeleteCategory", { name: "the user category" }), "Delete category “the user category”?");
  assert.equal(translate("taskUI.deletedTasks", { count: 1 }), "Deleted 1 task");
  assert.equal(translate("taskUI.deletedTasks", { count: 2 }), "Deleted 2 tasks");
  assert.equal(translate("taskUI.uncategorizedCount", { count: 1 }), "1 task is uncategorized.");
  assert.equal(
    translate("taskUI.categoryUsed", { count: 1 }),
    "1 task uses this category. Renaming updates the task list.",
  );
  for (const kind of ["exact_domain", "exact_ip", "exact_url", "fuzzy_domain", "fuzzy_ip", "fuzzy_url", "cidr"])
    assert.ok(Object.hasOwn(resources.en.translation, `taskUI.assetRule.${kind}`));
  const upload = tree.statements.find((node) => ts.isFunctionDeclaration(node) && node.name?.text === "appendUploads");
  assert.ok(upload.getText(tree).includes("the worker can open them with Read/Bash by path"));
});

test("the task runtime validation preserves the unknown details and the schedule validation stays intact", async () => {
  const { taskError } = loadSource("task-runtime.ts");
  const i18n = createAppI18n();
  await i18n.changeLanguage("en");
  const translate = i18n.t.bind(i18n);
  assert.equal(
    taskError(new Error("Category name already exists"), translate),
    "A category with this name already exists",
  );
  assert.equal(
    taskError(new Error("Remark must be at most 200 characters"), translate),
    "Notes must be 200 characters or fewer",
  );
  assert.equal(
    taskError(new Error("the end date must not be earlier than the start date"), translate),
    "End date cannot be before start date",
  );
  assert.equal(
    taskError(new Error("the raw system or third-party detail"), translate),
    "the raw system or third-party detail",
  );
  assert.equal(translate("taskUI.phase.snapshot_database"), "Creating database snapshot");
});
