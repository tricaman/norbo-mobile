import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  REVIEW_PROMPT_INTERVAL_MS,
  decideAutomaticPrompt,
  reviewListingUrl,
} from "./review-prompt.ts";

const DAY = 24 * 60 * 60 * 1000;

const APP_STORE_URL = "https://apps.apple.com/app/id6794615057";
const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=app.mariustrica.norbo";

describe("reviewListingUrl", () => {
  it("opens the App Store straight on the review composer", () => {
    assert.equal(
      reviewListingUrl({
        storeUrl: APP_STORE_URL,
        platform: "ios",
        appVariant: "production",
      }),
      `${APP_STORE_URL}?action=write-review`,
    );
  });

  it("keeps a query the listing url already carries", () => {
    assert.equal(
      reviewListingUrl({
        storeUrl: `${APP_STORE_URL}?uo=4`,
        platform: "ios",
        appVariant: "production",
      }),
      `${APP_STORE_URL}?uo=4&action=write-review`,
    );
  });

  it("opens the plain Play listing, which has no review deep link", () => {
    assert.equal(
      reviewListingUrl({
        storeUrl: PLAY_STORE_URL,
        platform: "android",
        appVariant: "production",
      }),
      PLAY_STORE_URL,
    );
  });

  it("hides the row outside production builds, which would open the production listing", () => {
    for (const appVariant of ["preview", "development", undefined]) {
      assert.equal(
        reviewListingUrl({ storeUrl: APP_STORE_URL, platform: "ios", appVariant }),
        null,
      );
    }
  });

  it("has nothing to open without a store url", () => {
    assert.equal(
      reviewListingUrl({
        storeUrl: null,
        platform: "ios",
        appVariant: "production",
      }),
      null,
    );
  });

  it("treats an empty store url as no store url", () => {
    assert.equal(
      reviewListingUrl({
        storeUrl: "  ",
        platform: "android",
        appVariant: "production",
      }),
      null,
    );
  });
});

describe("decideAutomaticPrompt", () => {
  const now = Date.UTC(2026, 9, 3);

  it("waits a week between prompts", () => {
    assert.equal(REVIEW_PROMPT_INTERVAL_MS, 7 * DAY);
  });

  it("only starts the clock on the first completed task, so it never asks on day one", () => {
    assert.equal(
      decideAutomaticPrompt({ lastPromptedAt: null, now }),
      "start-clock",
    );
  });

  it("restarts the clock when the stored time is in the future instead of asking", () => {
    // The device clock moved backwards, or a restored backup carried a later
    // value: asking now would skip both the week and the day-one rule.
    assert.equal(
      decideAutomaticPrompt({ lastPromptedAt: now + 30 * DAY, now }),
      "start-clock",
    );
    assert.equal(
      decideAutomaticPrompt({ lastPromptedAt: now + 1, now }),
      "start-clock",
    );
  });

  it("waits until the interval has elapsed", () => {
    assert.equal(
      decideAutomaticPrompt({ lastPromptedAt: now - 6 * DAY, now }),
      "wait",
    );
    assert.equal(
      decideAutomaticPrompt({
        lastPromptedAt: now - REVIEW_PROMPT_INTERVAL_MS + 1,
        now,
      }),
      "wait",
    );
  });

  it("asks exactly at the interval", () => {
    assert.equal(
      decideAutomaticPrompt({
        lastPromptedAt: now - REVIEW_PROMPT_INTERVAL_MS,
        now,
      }),
      "ask",
    );
  });

  it("asks once past the interval", () => {
    assert.equal(
      decideAutomaticPrompt({ lastPromptedAt: now - 8 * DAY, now }),
      "ask",
    );
  });
});
