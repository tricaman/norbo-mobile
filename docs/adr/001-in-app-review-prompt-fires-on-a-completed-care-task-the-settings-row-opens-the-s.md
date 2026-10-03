# 001: In-app review prompt fires on a completed care task; the settings row opens the store listing

- **Date**: 2026-10-03
- **Status**: accepted
- **Tags**: mobile, growth, store-review
- **Author**: webidoo-ai-mcp

## Context

norbo-mobile had no way to ask for an App Store / Play rating. dit-mobile had just shipped one (expo-store-review, weekly MMKV throttle) and moved it from launch to a payoff moment, because at launch the user has done nothing yet and iOS spends one of its 3 yearly prompts whether the user took it in or not. norbo has no WebSocket and no single payoff event like dit's dah; its payoff is a care task it was tracking getting done. Apple ("Avoid requesting a review as the result of a user action") and Google ("you should not have a call-to-action option (such as a button) to trigger the API") both say a button must link to the store listing, because the capped sheet may silently not show. A code review of the first port found that an ask could be armed from the background, that a future timestamp bypassed the throttle, that an in-flight flag could stick, and that UAT builds linked to the production listing.

## Decision

Add expo-store-review 55.0.18 (the SDK 55 version). Every in-app complete of a reminder or a scheduled health event goes through the shared hooks useCompleteReminder and useCompletePetEvent, which call onCareTaskCompleted(); the push "done" action calls the API directly and never prompts. A completion counts only while AppState is "active". The pure decideAutomaticPrompt runs at completion time: no timestamp or a future one restarts the clock (never asks on day one), under 7 days waits, otherwise one ask is armed for 3s (REVIEW_MOMENT_DELAY_MS), dropped if the app goes to background and re-checked at fire time. The ask is native-sheet-only, spends the MMKV slot before requestReview() and refunds it only on a rejection, so no in-flight flag exists. The "rate norbo" settings row shows only in production builds, never calls requestReview(), restarts the clock first and opens fallbackStoreUrl() with action=write-review appended on iOS after any existing query. Pure decisions are tested with node --test under a separate tsconfig.test.json (types node, erasableSyntaxOnly, verbatimModuleSyntax); the app tsconfig sets types [] so @types/node (pinned to the 24 line) stays out of app code.

## Consequences

Positive: the sheet appears right after norbo visibly did its job, never at launch, never on day one, and never after a clock correction; the settings row always does something visible; the trigger lives in two hooks instead of five copies; tsc now rejects what Node's strip-only loader rejects and Node-only APIs in app code; no backend change. Negative: users who only complete tasks from the push action, or use neither reminders nor scheduled events, are reached only through the settings row; testers cannot see the row in UAT or dev builds; a new native module needs new build numbers (iOS 11, Android 24 at the time) and dev clients built before it crash at import until rebuilt; on Android, expo-store-review can crash if the activity is destroyed during Play's flow, which JS cannot prevent; diverges from dit, whose settings row still tries the native sheet first.

## What would end this

Store data shows too few prompts are shown (most completions happen through the push action), at which point a foreground-safe trigger from the push tap should be added; or Apple / Google start allowing button-triggered review sheets; or expo-store-review fixes its Android activity handling; or norbo gets a clearer single payoff event.

## Alternatives Considered

1. Prompt 4s after launch (dit 1.8.x / aplomb parity): simplest, but asks before the user has done anything
1. Settings row tries the native sheet first, like dit: looks broken once the quota is spent, against both store guidelines
1. Write the timestamp only after requestReview() resolves, guarded by an in-flight flag (dit): a Play flow that never settles leaves the flag stuck for the whole process
1. Treat a future timestamp as due (dit): a clock correction lets the prompt fire on day one
1. Lazy-require expo-store-review so old dev clients stay up: more moving parts for a dev-only failure, since store builds always ship the module
1. jest + jest-expo as the test runner (webidoo-platform-expo default): a heavy toolchain for a dependency-free module; node --test needs no runner dependency
1. A custom 'enjoying norbo?' pre-prompt before the OS sheet: review gating, discouraged by Apple and against Google Play policy
