import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { chartMonth, formatDate, formatRelative } from "./format-date.ts";

const DAY = new Date(2026, 4, 3, 9, 5);
const inDays = (n: number): Date => new Date(2026, 4, 3 + n, 9, 5);

describe("formatDate", () => {
  it("writes the month in the app language", () => {
    assert.equal(formatDate(DAY, "full", "it"), "3 maggio 2026");
    assert.equal(formatDate(DAY, "full", "de-DE"), "3. Mai 2026");
    assert.equal(formatDate(DAY, "full", "es-ES"), "3 de mayo de 2026");
    assert.equal(formatDate(DAY, "dayMonth", "ru-RU"), "3 мая");
    assert.equal(formatDate(DAY, "monthYear", "ru-RU"), "май 2026");
    assert.equal(formatDate(DAY, "full", "ur"), "3 مئی 2026");
    assert.equal(formatDate(DAY, "medium", "hi-IN"), "3 मई 2026");
  });

  it("puts year, month and day in order for Japanese and Chinese", () => {
    assert.equal(formatDate(DAY, "medium", "ja-JP"), "2026年5月3日");
    assert.equal(formatDate(DAY, "dayMonth", "zh-CN"), "5月3日");
    assert.equal(formatDate(DAY, "monthYear", "zh-CN"), "2026年5月");
  });

  it("accepts ISO strings and falls back to English", () => {
    assert.equal(formatDate("2026-05-03", "medium", "xx"), "3 May 2026");
  });
});

describe("formatRelative", () => {
  const cases: [string, number, string][] = [
    ["it", 2, "tra 2 giorni"],
    ["ro", -21, "21 zile în urmă"],
    ["ar", 2, "خلال يومين"],
    ["ar", 5, "خلال 5 أيام"],
    ["ar", -21, "منذ 21 يومًا"],
    ["hi-IN", 2, "2 दिन में"],
    ["hi-IN", -21, "21 दिन पहले"],
    ["bn-BD", 2, "2 দিন পরে"],
    ["ur", 2, "2 دن میں"],
    ["ur", -21, "21 دن پہلے"],
  ];
  for (const [language, days, expected] of cases) {
    it(`${language} ${days} days`, () => {
      assert.equal(formatRelative(inDays(days), language, DAY), expected);
    });
  }
});

describe("chartMonth", () => {
  it("falls back to the number where the chart font has no letters", () => {
    assert.equal(chartMonth("2026-05", "it"), "mag");
    assert.equal(chartMonth("2026-05", "ru-RU"), "май");
    assert.equal(chartMonth("2026-05", "ar"), "5");
    assert.equal(chartMonth("2026-12", "ja-JP"), "12");
  });
});
