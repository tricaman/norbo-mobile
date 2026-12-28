import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FallbackPluralRules } from "../plural-rules.ts";
import ar from "./ar.ts";
import bn from "./bn.ts";
import de from "./de.ts";
import en from "./en.ts";
import es from "./es.ts";
import fr from "./fr.ts";
import hi from "./hi.ts";
import id from "./id.ts";
import italian from "./it.ts";
import ja from "./ja.ts";
import pt from "./pt.ts";
import ro from "./ro.ts";
import ru from "./ru.ts";
import tr from "./tr.ts";
import ur from "./ur.ts";
import zh from "./zh.ts";

const LOCALES = { ar, bn, de, en, es, fr, hi, id, it: italian, ja, pt, ro, ru, tr, ur, zh };
const PLURAL = /_(zero|one|two|few|many|other)$/;

function flatten(
  node: object,
  path = "",
  out: Record<string, string> = {},
): Record<string, string> {
  for (const [key, value] of Object.entries(node)) {
    const next = path ? `${path}.${key}` : key;
    if (typeof value === "string") out[next] = value;
    else flatten(value as object, next, out);
  }
  return out;
}

const placeholders = (text: string): string[] =>
  [...new Set(text.match(/{{\w+}}/g) ?? [])].sort();

const reference = flatten(italian);
const english = flatten(en);
const pluralBases = new Set(
  Object.keys(reference)
    .filter((key) => key.endsWith("_other"))
    .map((key) => key.replace(PLURAL, "")),
);

for (const [language, tree] of Object.entries(LOCALES)) {
  const texts = flatten(tree);

  describe(`locale ${language}`, () => {
    it("has every text of the reference locale and nothing else", () => {
      const names = (all: Record<string, string>): string[] =>
        [...new Set(Object.keys(all).map((k) => {
          const base = k.replace(PLURAL, "");
          return pluralBases.has(base) ? base : k;
        }))].sort();
      assert.deepEqual(names(texts), names(reference));
    });

    it("has every plural form its grammar needs", () => {
      const { pluralCategories } = new FallbackPluralRules(language).resolvedOptions();
      for (const base of pluralBases) {
        for (const category of pluralCategories) {
          assert.ok(texts[`${base}_${category}`], `${base}_${category}`);
        }
      }
    });

    it("keeps the placeholders", () => {
      for (const [key, text] of Object.entries(texts)) {
        if (PLURAL.test(key)) continue;
        assert.deepEqual(placeholders(text), placeholders(reference[key]), key);
      }
    });

    it("has no sentence left in English", () => {
      if (language === "en") return;
      const left = Object.entries(texts).filter(
        ([key, text]) =>
          text === english[key] && /[a-z]+ [a-z]+ [a-z]+/i.test(text),
      );
      assert.deepEqual(left, []);
    });
  });
}
