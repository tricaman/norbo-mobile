/**
 * Translation keys for the reminder push actions. They reuse the in-app
 * reminder labels, so the notification buttons match the app's wording.
 *
 * Dependency-free on purpose: the node test runner imports this file directly.
 */
export const REMINDER_ACTION_LABEL_KEYS = {
  done: "reminders.actions.done",
  snooze: "petDetail.timeline.pillTomorrow",
} as const;

type ReminderActionLabelKey =
  (typeof REMINDER_ACTION_LABEL_KEYS)[keyof typeof REMINDER_ACTION_LABEL_KEYS];

/** Localized titles for the "done" and "snooze until tomorrow" push actions. */
export function reminderActionLabels(
  translate: (key: ReminderActionLabelKey) => string,
): { done: string; snooze: string } {
  return {
    done: translate(REMINDER_ACTION_LABEL_KEYS.done),
    snooze: translate(REMINDER_ACTION_LABEL_KEYS.snooze),
  };
}
