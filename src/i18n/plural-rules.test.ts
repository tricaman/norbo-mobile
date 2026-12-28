import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FallbackPluralRules, pluralCategory } from "./plural-rules.ts";

const LIKE_CLDR = [
  "en", "it", "ar", "de-DE", "es-ES", "fr-FR", "hi-IN", "pt-BR",
  "ro", "ru-RU", "tr-TR", "ur", "bn-BD",
];

describe("pluralCategory", () => {
  for (const language of LIKE_CLDR) {
    it(`agrees with CLDR for ${language}`, () => {
      const rules = new Intl.PluralRules(language);
      for (let n = 0; n <= 250; n++) {
        assert.equal(pluralCategory(language, n), rules.select(n), `n=${n}`);
      }
    });
  }

  it("keeps a form for exactly one where CLDR has a single form", () => {
    for (const language of ["id", "ja-JP", "zh-CN"]) {
      assert.equal(pluralCategory(language, 1), "one");
      assert.equal(pluralCategory(language, 0), "other");
      assert.equal(pluralCategory(language, 21), "other");
    }
  });
});

describe("FallbackPluralRules", () => {
  it("answers i18next the way Intl.PluralRules does", () => {
    const rules = new FallbackPluralRules("ru");
    assert.equal(rules.select(5), "many");
    assert.deepEqual(rules.resolvedOptions().pluralCategories, [
      "one", "few", "many", "other",
    ]);
  });
});
