import { decideAutomaticPrompt, reviewListingUrl } from "@/utils/review-prompt";
import { fallbackStoreUrl } from "@/utils/store-url";
import Constants from "expo-constants";
import * as StoreReview from "expo-store-review";
import { AppState, Linking, Platform } from "react-native";
import { createMMKV } from "react-native-mmkv";

/**
 * Thin wrapper around `expo-store-review`, which fronts SKStoreReviewController
 * on iOS and Play In-App Review on Android: one call covers both, so the
 * automatic prompt never branches on platform.
 *
 * The decisions themselves live in `utils/review-prompt.ts` (pure, unit
 * tested); this file only owns the native calls, the moment and the throttle
 * timestamp.
 *
 * Calls are FAIL-OPEN, like `in-app-updates.ts`: a store that will not talk to
 * us is never worth an error in the user's face. Loading is not: the static
 * import runs `requireNativeModule("ExpoStoreReview")`, which throws on a
 * binary built before the dependency (an old dev client), so such a client
 * crashes until it is rebuilt. Store builds always ship the module, since
 * norbo has no OTA updates.
 */

/**
 * How long after a completed task the automatic prompt fires: long enough for
 * the success toast and the screen change to land first.
 */
export const REVIEW_MOMENT_DELAY_MS = 3000;

const storage = createMMKV({ id: "norbo-review" });
const LAST_PROMPTED_AT_KEY = "lastPromptedAt";

/** An automatic ask is armed: at most one at a time. */
let isAskPending = false;

/**
 * Epoch millis of the last prompt, or null when there is none, including a
 * value we cannot make sense of, which then reads as never asked.
 */
function readLastPromptedAt(): number | null {
  const raw = storage.getString(LAST_PROMPTED_AT_KEY);

  if (!raw) {
    return null;
  }

  const parsed = Number(raw);

  return Number.isFinite(parsed) ? parsed : null;
}

function writeLastPromptedAt(at: number): void {
  storage.set(LAST_PROMPTED_AT_KEY, String(at));
}

/**
 * The url the "rate norbo" settings row opens, or null when the row must not
 * show (see `reviewListingUrl`).
 */
export function reviewListing(): string | null {
  return reviewListingUrl({
    storeUrl: fallbackStoreUrl(),
    platform: Platform.OS,
    appVariant: Constants.expoConfig?.extra?.appVariant,
  });
}

/**
 * The "rate norbo" settings row: opens the store listing, never the native
 * sheet (see `reviewListingUrl`).
 *
 * The weekly clock restarts BEFORE the store opens, so the automatic prompt
 * cannot turn up a few days after the user rated: on iOS the hand-off can
 * suspend norbo before anything after `openURL` runs. Restarting it for a
 * listing that then failed to open is harmless.
 *
 * @param url - from `reviewListing()`
 */
export async function openReviewListing(url: string): Promise<void> {
  writeLastPromptedAt(Date.now());

  try {
    await Linking.openURL(url);
  } catch {
    // Fail-open: no listing, no error message.
  }
}

/**
 * Called by `useCompleteReminder` and `useCompletePetEvent` when a care task
 * norbo was tracking got done in the app: the moment it has just done its
 * job. The "done" action of a reminder push never gets here: it runs outside
 * React, possibly in the background, where no sheet can show.
 *
 * Only a task completed in front of the user counts. The request can resolve
 * after the user left the app, and an ask armed then would never see a
 * "background" event, so it would fire on the next open.
 *
 * Going to the background drops the armed ask instead of letting it run:
 * Android pauses JS timers there and fires the overdue one on resume, once
 * AppState already reads "active", so the sheet would greet the user hours
 * after the task. `inactive` keeps it: it is transient on iOS (Notification
 * Center, Control Center, an incoming call).
 */
export function onCareTaskCompleted(): void {
  if (AppState.currentState !== "active" || isAskPending) {
    return;
  }

  const now = Date.now();
  const decision = decideAutomaticPrompt({
    lastPromptedAt: readLastPromptedAt(),
    now,
  });

  if (decision === "start-clock") {
    writeLastPromptedAt(now);

    return;
  }

  if (decision === "wait") {
    return;
  }

  const timer = setTimeout(() => {
    cancel();
    void requestAutomaticReview();
  }, REVIEW_MOMENT_DELAY_MS);
  const appStateSub = AppState.addEventListener("change", (state) => {
    if (state === "background") {
      cancel();
    }
  });
  const cancel = () => {
    clearTimeout(timer);
    appStateSub.remove();
    isAskPending = false;
  };

  isAskPending = true;
}

/**
 * The automatic prompt, fired by `onCareTaskCompleted` shortly after a task.
 *
 * Native sheet only: unlike the settings row it never falls back to the store
 * listing, since throwing the user out to the store unasked is worse than
 * skipping the run. `isAvailableAsync()` is false on TestFlight builds.
 *
 * The slot is spent BEFORE the native call and refunded only on a rejection,
 * which means nothing was shown (Android: Play's flow failed; iOS: no
 * foreground scene). Spending it first keeps a completion during Play's flow,
 * which can take seconds, from arming a second flow, and a flow that never
 * settles (Play's dialog cleared from under it) from blocking anything: it
 * simply counts as spent. iOS never says whether the sheet was drawn (it is
 * capped at 3 per user per year) either.
 */
async function requestAutomaticReview(): Promise<void> {
  const lastPromptedAt = readLastPromptedAt();
  const now = Date.now();

  // Backstop: the settings row may have restarted the clock since the ask was
  // armed, and no sheet can show from the background.
  if (
    AppState.currentState !== "active" ||
    decideAutomaticPrompt({ lastPromptedAt, now }) !== "ask"
  ) {
    return;
  }

  try {
    if (!(await StoreReview.isAvailableAsync())) {
      return;
    }

    writeLastPromptedAt(now);
    await StoreReview.requestReview();
  } catch {
    // Fail-open. Refund the slot, unless something stored a newer time since.
    if (lastPromptedAt !== null && readLastPromptedAt() === now) {
      writeLastPromptedAt(lastPromptedAt);
    }
  }
}
