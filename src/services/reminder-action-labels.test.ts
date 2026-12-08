import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  REMINDER_ACTION_LABEL_KEYS,
  reminderActionLabels,
} from "./reminder-action-labels.ts";

describe("reminderActionLabels", () => {
  it("translates both push actions through the given function", () => {
    const labels = reminderActionLabels((key) => `t(${key})`);

    assert.deepEqual(labels, {
      done: `t(${REMINDER_ACTION_LABEL_KEYS.done})`,
      snooze: `t(${REMINDER_ACTION_LABEL_KEYS.snooze})`,
    });
  });

  it("reuses the in-app reminder labels", () => {
    assert.deepEqual(REMINDER_ACTION_LABEL_KEYS, {
      done: "reminders.actions.done",
      snooze: "petDetail.timeline.pillTomorrow",
    });
  });
});
