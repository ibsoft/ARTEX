import type { TFunction } from "i18next";

// Recognize existing server-owned schedule messages, including stored history.
// Unknown details and user content are preserved verbatim.
const messages: Record<string, string> = {
  "Demo mode does not execute the scheduled tasks, please run this in an actual deployment":
    "schedule.runtime.demoNoExecution",
  "Invalid schedule ID": "schedule.runtime.invalidId",
  "Schedule not found": "schedule.runtime.notFound",
  "Could not start the scheduled task": "schedule.runtime.cannotStart",
  "schedule name must not be empty": "schedule.runtime.nameRequired",
  "the timezone must be either Beijing time or the current system timezone": "schedule.runtime.timezoneRequired",
  "the rule must be either one-off or weekly": "schedule.runtime.ruleRequired",
  "the start time format is invalid, please use HH:MM": "schedule.runtime.startTimeInvalid",
  "the end time format is invalid, please use HH:MM": "schedule.runtime.endTimeInvalid",
  "the start date format is invalid": "schedule.runtime.startDateInvalid",
  "the end date format is invalid": "schedule.runtime.endDateInvalid",
  "the end date must not be earlier than the start date": "schedule.runtime.endDateBeforeStart",
  "on the same day the end time must be later than the start time": "schedule.runtime.endTimeBeforeStart",
  "the weekday selection must be Monday to Sunday without duplicates": "schedule.runtime.weekdaysInvalid",
  "a weekly schedule must select at least one day": "schedule.runtime.weekdaysRequired",
  "the bound task ids are invalid or duplicated": "schedule.runtime.taskIdsInvalid",
  "at most 100 tasks can be selected": "schedule.runtime.tooManyTasks",
  "task_id is invalid": "schedule.runtime.taskIdInvalid",
  "Manual run now": "schedule.runtime.manualRun",
  "Failed to read the task state": "schedule.runtime.stateFailed",
  "Manual pause takes precedence": "schedule.runtime.manualPause",
  "Run now": "schedule.runtime.runNow",
  "Run now (explicitly resuming a manual pause)": "schedule.runtime.forceResume",
  "schedule window": "schedule.runtime.window",
  "No available nodes in the proxy pool; add and enable nodes in the proxy settings first":
    "error.proxy_pool_no_available_nodes",
};
const taskMessages: [RegExp, string][] = [
  [/^Task #(\d+) was not found$/, "schedule.runtime.taskNotFound"],
  [/^Task #(\d+) does not exist$/, "schedule.runtime.taskMissing"],
  [/^Task #(\d+) has ended and cannot run immediately$/, "schedule.runtime.taskEnded"],
  [/^Failed to read the state of task #(\d+)$/, "schedule.runtime.taskStateFailed"],
  [/^Task #(\d+) was paused manually, so the schedule cannot force-resume it$/, "schedule.runtime.taskManualPause"],
];
export function scheduleRuntimeText(value: string, translate: TFunction): string {
  const key = messages[value];
  if (key) return translate(key);
  for (const [pattern, message] of taskMessages) {
    const match = pattern.exec(value);
    if (match) return translate(message, { id: match[1] });
  }
  // Scheduler summaries join several task failures with semicolons.
  if (value.includes("; ") && value.startsWith("Task #"))
    return value
      .split("; ")
      .map((part) => scheduleRuntimeText(part, translate))
      .join("; ");
  const taskError = /^Task #(\d+)[:：]\s*([\s\S]*)$/.exec(value);
  if (taskError)
    return translate("schedule.runtime.taskError", {
      id: taskError[1],
      message: scheduleRuntimeText(taskError[2], translate),
    });
  return value;
}
