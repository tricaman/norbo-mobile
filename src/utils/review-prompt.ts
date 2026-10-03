/**
 * Pure decisions behind the in-app review prompt.
 *
 * Dependency-free on purpose (no react-native, no expo): the node test runner
 * imports this file directly. Everything native lives in
 * `services/store-review.ts`.
 */

/** How long the automatic prompt stays quiet between two asks. */
export const REVIEW_PROMPT_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * - `start-clock`: store `now` and do not ask
 * - `wait`: the interval since the last ask has not elapsed yet
 * - `ask`: the automatic prompt may show
 */
export type PromptDecision = "start-clock" | "wait" | "ask";

/**
 * What a completed care task does to the automatic prompt.
 *
 * Nothing stored means it has never asked: the first completed task only
 * starts the clock, so the first prompt lands one interval in, never on day
 * one. A stored time in the future means the device clock moved backwards (or
 * a restored backup carried a later value): counting that as due would skip
 * both the week and the day-one rule, and leaving it alone would lock the
 * prompt out until real time catches up, so it restarts the clock instead.
 *
 * @param lastPromptedAt - epoch millis of the last ask, or null when none
 * @param now - epoch millis of the completed task
 * @returns what the caller does with this task
 */
export function decideAutomaticPrompt({
  lastPromptedAt,
  now,
}: {
  lastPromptedAt: number | null;
  now: number;
}): PromptDecision {
  if (lastPromptedAt === null || lastPromptedAt > now) {
    return "start-clock";
  }

  return now - lastPromptedAt >= REVIEW_PROMPT_INTERVAL_MS ? "ask" : "wait";
}

/**
 * The page the "rate norbo" settings row opens, or null when the row must not
 * show.
 *
 * A button never asks for the native sheet: the OS caps it (iOS 3 a year, Play
 * an undisclosed quota) and then shows nothing, so the tap would look broken.
 * Apple and Google both say to link to the store listing instead.
 *
 * Only production builds get the row: the store ids in `app.config.ts` extra
 * belong to the production app in every variant, so a UAT or dev build would
 * send testers to review the public listing.
 *
 * On iOS `action=write-review` opens the App Store straight on the review
 * composer (Apple's documented deep link), appended after any query the url
 * already carries. Play has no equivalent, so Android gets the plain listing.
 *
 * @param storeUrl - the store listing, or null when it is unknown
 * @param platform - React Native `Platform.OS`
 * @param appVariant - `extra.appVariant` from `app.config.ts`
 * @returns the url to open, or null when the row must not show
 */
export function reviewListingUrl({
  storeUrl,
  platform,
  appVariant,
}: {
  storeUrl: string | null;
  platform: string;
  appVariant: string | undefined;
}): string | null {
  if (appVariant !== "production") {
    return null;
  }

  if (storeUrl === null || storeUrl.trim() === "") {
    return null;
  }

  if (platform !== "ios") {
    return storeUrl;
  }

  const separator = storeUrl.includes("?") ? "&" : "?";

  return `${storeUrl}${separator}action=write-review`;
}
