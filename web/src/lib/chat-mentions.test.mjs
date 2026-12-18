import assert from "node:assert/strict";
import test from "node:test";
import { activeMention, mentionSearch, mentionToken, selectedMentions } from "./chat-mentions.ts";

// The legacy Chinese mention labels are spelled with \u escapes so this test
// file contains no CJK characters while still covering the legacy token form.
const LEGACY = {
  task: "\u4efb\u52a1",
  schedule: "\u8ba1\u5212\u4efb\u52a1",
  finding: "\u6f0f\u6d1e",
  asset: "\u8d44\u4ea7",
  company: "\u4f01\u4a1e",
  endpoint: "\u63a5\u53e3",
  ip: "IP",
  app: "\u5e94\u7528",
  root_domain: "\u57df\u540d",
  subdomain: "\u5b50\u57df\u540d",
  service: "\u670d\u52a1",
};

test("mention trigger supports Chinese and cursor placement without hijacking email", () => {
  assert.equal(activeMention("user@example.com", 16), null);
  assert.equal(activeMention(`\u5df2\u9009 @[${LEGACY.finding}#1 X]`, 12), null);
  assert.deepEqual(activeMention(`\u67e5\u770b@${LEGACY.finding} \u540e\u9762\u7684\u6587\u5b57`, 5), {
    start: 2,
    end: 5,
    query: LEGACY.finding,
  });
  assert.equal(activeMention(`@${LEGACY.finding}\n\u4e0b\u4e00\u884c`, 8), null);
});

test("categories, Chinese aliases, IP and keyword search", () => {
  assert.equal(mentionSearch("").categories.length, 11);
  assert.equal(mentionSearch("\u4efb").categories[0].kind, "task");
  assert.equal(mentionSearch(LEGACY.task).kind, "task");
  assert.equal(mentionSearch(`${LEGACY.task} 5`).query, "5");
  assert.equal(mentionSearch("task 5").kind, "task");
  assert.equal(mentionSearch("\u8ba1\u5212").categories[0].kind, "schedule");
  assert.equal(mentionSearch(LEGACY.schedule).kind, "schedule");
  assert.equal(mentionSearch(`${LEGACY.schedule} \u591c\u95f4`).query, "\u591c\u95f4");
  assert.equal(mentionSearch("schedule 2").kind, "schedule");
  assert.equal(mentionSearch("schedule 2").query, "2");
  assert.equal(mentionSearch("\u6f0f").categories[0].kind, "finding");
  assert.equal(mentionSearch(LEGACY.finding).kind, "finding");
  assert.equal(mentionSearch(`${LEGACY.finding}SQL\u6ce8\u5165`).query, "SQL\u6ce8\u5165");
  assert.equal(mentionSearch("ip 192.0.2.1").kind, "ip");
  assert.equal(mentionSearch(`${LEGACY.endpoint} GET /api`).query, "GET /api");
  assert.equal(mentionSearch("acme.com").kind, "");
});

test("tokens roundtrip labels and removing one reference preserves its neighbors", () => {
  const first = mentionToken({ kind: "finding", id: 12, label: "\u6807\u9898[1]\n\u63cf\u8ff0" });
  const second = mentionToken({ kind: "ip", id: 13, label: "192.0.2.1" });
  const value = `\u5206\u6790 ${first} \u548c ${second}`;
  const selected = selectedMentions(value);
  assert.equal(selected.length, 2);
  assert.equal(selected[0].label, "Finding #12 · \u6807\u9898(1) \u63cf\u8ff0");
  const next = value.slice(0, selected[0].start) + value.slice(selected[0].start + selected[0].token.length);
  assert.equal(selectedMentions(next)[0].token, second);
});

test("all mention kinds use stable tokens and recognize their legacy Chinese form", () => {
  const kinds = ["task", "schedule", "finding", "asset", "company", "endpoint", "ip", "app", "root_domain", "subdomain", "service"];
  const legacy = [LEGACY.task, LEGACY.schedule, LEGACY.finding, LEGACY.asset, LEGACY.company, LEGACY.endpoint, LEGACY.ip, LEGACY.app, LEGACY.root_domain, LEGACY.subdomain, LEGACY.service];
  for (const [i, kind] of kinds.entries()) {
   const token = mentionToken({kind, id:i + 1, label:"Keep \u7528\u6237\u540d\u79f0"});
   assert.ok(token.startsWith("@[" + kind + "#"));
   const english = key => "Translated " + key;
   assert.equal(selectedMentions(token, english)[0].label, "Translated mention." + kind + " #" + (i+1) + " · Keep \u7528\u6237\u540d\u79f0");
   assert.equal(selectedMentions("@[" + legacy[i] + "#" + (i+1) + "]", english)[0].label, "Translated mention." + kind + " #" + (i+1));
 }
});
test("English display names and old aliases select the same categories", () => {
  for(const [query,kind] of [["Endpoint GET /api","endpoint"],["api GET /api","endpoint"],["Application Example","app"],["Root domain example.com","root_domain"],["root_domain example.com","root_domain"]]) {
   const result=mentionSearch(query); assert.equal(result.kind,kind); assert.notEqual(result.query,query);
  }
  assert.equal(mentionSearch("application").kind,"app");
  assert.equal(mentionSearch("root d").categories[0].kind,"root_domain");
  assert.equal(selectedMentions("@[unknown#2]").length,0);
});
