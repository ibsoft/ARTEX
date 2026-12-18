import type { TFunction } from "i18next";

import { localizedError } from "./errors";
import { scheduleRuntimeText } from "./schedule-runtime";

const messages: Record<string, string> = {
  "Request body too large": "taskUI.runtime.requestTooLarge",
  "Task name must not be empty": "taskUI.runtime.nameRequired",
  "The task is being deleted and cannot be controlled": "taskUI.runtime.deleting",
  "A terminal task cannot be paused": "taskUI.runtime.terminalPause",
  "The task is already paused": "taskUI.runtime.alreadyPaused",
  "The worker count must not be negative": "taskUI.runtime.workerNegative",
  "Template name already exists": "taskUI.runtime.templateExists",
  "The task is already running another archive or delete operation": "taskUI.runtime.archiveBusy",
  "The task still has running agents; pause it before archiving again": "taskUI.runtime.agentsRunning",
  "The task exploration records changed during the archive snapshot": "taskUI.runtime.snapshotChanged",
  "The archive package path must not be empty": "taskUI.runtime.emptyArchivePath",
  "The archive package path is outside the managed directory": "taskUI.runtime.archivePathOutside",
  "Invalid archive id": "taskUI.runtime.invalidArchiveId",
  "The archive does not exist": "taskUI.runtime.archiveNotFound",
  "Invalid task id": "taskUI.runtime.invalidTaskId",
  "task_ids must not be empty": "taskUI.runtime.taskIdsRequired",
  "At most 100 tasks can be processed at once": "taskUI.runtime.taskBatchLimit",
  "archive_ids must not be empty": "taskUI.runtime.archiveIdsRequired",
  "At most 100 archives can be processed at once": "taskUI.runtime.archiveBatchLimit",
  "Category name must not be empty": "taskUI.runtime.categoryRequired",
  "Category name must be at most 80 characters": "taskUI.runtime.categoryLimit",
  "Category name already exists": "taskUI.runtime.categoryExists",
  "Invalid task category id": "taskUI.runtime.invalidCategoryId",
  "action must be block or allow": "taskUI.runtime.invalidRuleAction",
};
const patterns: [RegExp, string][] = [
  [/^Task name must be at most (\d+) characters$/, "taskUI.runtime.nameLimit"],
  [/^Remark must be at most (\d+) characters$/, "taskUI.runtime.remarkLimit"],
  [/^The worker count must be at most (\d+)$/, "taskUI.runtime.workerLimit"],
  [/^task_ids count must be between 1 and (\d+)$/, "taskUI.runtime.taskIdCount"],
];
export function taskError(error: unknown, translate: TFunction): string {
  const value = scheduleRuntimeText(localizedError(error, translate), translate);
  if (messages[value]) return translate(messages[value]);
  for (const [pattern, key] of patterns) {
    const match = pattern.exec(value);
    if (match) return translate(key, { limit: match[1] });
  }
  return value;
}
