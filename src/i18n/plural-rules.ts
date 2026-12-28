/** CLDR plural categories, in the order i18next lists them. */
export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

const CATEGORIES: Record<string, PluralCategory[]> = {
  ar: ["zero", "one", "two", "few", "many", "other"],
  ro: ["one", "few", "other"],
  ru: ["one", "few", "many", "other"],
};

/** Languages where zero takes the singular too ("0 jour", "0 foto"). */
const ZERO_IS_ONE = new Set(["bn", "fr", "hi", "pt"]);

const baseLanguage = (language: string): string => language.split("-")[0];

function categoryAr(n: number): PluralCategory {
  const lastTwo = n % 100;

  if (n === 0) {
    return "zero";
  }

  if (n === 1) {
    return "one";
  }

  if (n === 2) {
    return "two";
  }

  if (lastTwo >= 3 && lastTwo <= 10) {
    return "few";
  }

  return lastTwo >= 11 ? "many" : "other";
}

function categoryRo(n: number): PluralCategory {
  const lastTwo = n % 100;

  if (n === 1) {
    return "one";
  }

  return n === 0 || (lastTwo >= 1 && lastTwo <= 19) ? "few" : "other";
}

function categoryRu(n: number): PluralCategory {
  const last = n % 10;
  const lastTwo = n % 100;
  const few = last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14);

  if (last === 1 && lastTwo !== 11) {
    return "one";
  }

  return few ? "few" : "many";
}

/**
 * Plural category of a whole number in one of the app's languages.
 *
 * Indonesian, Japanese and Chinese keep "one" for exactly 1, unlike CLDR:
 * copy such as "every month" against "every 3 months" needs the difference.
 */
export function pluralCategory(language: string, n: number): PluralCategory {
  const base = baseLanguage(language);

  if (base === "ar") {
    return categoryAr(n);
  }

  if (base === "ro") {
    return categoryRo(n);
  }

  if (base === "ru") {
    return categoryRu(n);
  }

  return n === 1 || (n === 0 && ZERO_IS_ONE.has(base)) ? "one" : "other";
}

/**
 * The part of `Intl.PluralRules` i18next reads. Hermes ships without it, and
 * i18next then treats every language as English, so Russian and Arabic would
 * never reach their other forms.
 */
export class FallbackPluralRules {
  private readonly language: string;

  constructor(language?: string | string[]) {
    this.language = (Array.isArray(language) ? language[0] : language) ?? "en";
  }

  select(n: number): PluralCategory {
    return pluralCategory(this.language, Math.abs(n));
  }

  resolvedOptions(): { pluralCategories: PluralCategory[] } {
    return {
      pluralCategories: CATEGORIES[baseLanguage(this.language)] ?? ["one", "other"],
    };
  }
}
