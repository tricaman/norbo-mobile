import { format, formatDistanceStrict, parse, parseISO } from "date-fns";
import type { FormatDistanceFn, Locale } from "date-fns";
import { ar } from "date-fns/locale/ar";
import { bn } from "date-fns/locale/bn";
import { de } from "date-fns/locale/de";
import { enUS } from "date-fns/locale/en-US";
import { es } from "date-fns/locale/es";
import { fr } from "date-fns/locale/fr";
import { hi } from "date-fns/locale/hi";
import { id } from "date-fns/locale/id";
import { it } from "date-fns/locale/it";
import { ja } from "date-fns/locale/ja";
import { ptBR } from "date-fns/locale/pt-BR";
import { ro } from "date-fns/locale/ro";
import { ru } from "date-fns/locale/ru";
import { tr } from "date-fns/locale/tr";
import { zhCN } from "date-fns/locale/zh-CN";

import { pluralCategory, type PluralCategory } from "./plural-rules.ts";

/** How much of a date to write. */
export type DateStyle = "full" | "medium" | "dayMonth" | "monthYear";

type Unit = "Seconds" | "Minutes" | "Hours" | "Days" | "Months" | "Years";
type Forms = Partial<Record<PluralCategory, string>> & { other: string };

interface RelativeWords {
  future: string;
  past: string;
  units: Record<Unit, string | Forms>;
}

/**
 * Relative time for the languages where date-fns has none (Urdu) or gets it
 * wrong: the Arabic dual keeps its nominative after "in", and Hindi and
 * Bengali mix native digits into an app that writes Latin ones.
 */
const RELATIVE: Record<"ar" | "bn" | "hi" | "ur", RelativeWords> = {
  ar: {
    future: "خلال {}",
    past: "منذ {}",
    units: {
      Seconds: { one: "ثانية واحدة", two: "ثانيتين", few: "# ثوانٍ", other: "# ثانية" },
      Minutes: { one: "دقيقة واحدة", two: "دقيقتين", few: "# دقائق", other: "# دقيقة" },
      Hours: { one: "ساعة واحدة", two: "ساعتين", few: "# ساعات", other: "# ساعة" },
      Days: { one: "يوم واحد", two: "يومين", few: "# أيام", many: "# يومًا", other: "# يوم" },
      Months: { one: "شهر واحد", two: "شهرين", few: "# أشهر", many: "# شهرًا", other: "# شهر" },
      Years: { one: "سنة واحدة", two: "سنتين", few: "# سنوات", other: "# سنة" },
    },
  },
  bn: {
    future: "{} পরে",
    past: "{} আগে",
    units: {
      Seconds: "# সেকেন্ড",
      Minutes: "# মিনিট",
      Hours: "# ঘণ্টা",
      Days: "# দিন",
      Months: "# মাস",
      Years: "# বছর",
    },
  },
  hi: {
    future: "{} में",
    past: "{} पहले",
    units: {
      Seconds: "# सेकंड",
      Minutes: "# मिनट",
      Hours: "# घंटे",
      Days: "# दिन",
      Months: "# महीने",
      Years: "# साल",
    },
  },
  ur: {
    future: "{} میں",
    past: "{} پہلے",
    units: {
      Seconds: "# سیکنڈ",
      Minutes: "# منٹ",
      Hours: "# گھنٹے",
      Days: "# دن",
      Months: "# مہینے",
      Years: "# سال",
    },
  },
};

function relativeWords(language: keyof typeof RELATIVE): FormatDistanceFn {
  const { future, past, units } = RELATIVE[language];

  return (token, count, options) => {
    // formatDistanceStrict only asks for the exact units, "xDays" and the like.
    const unit = units[token.slice(1) as Unit];
    const forms: Forms = typeof unit === "string" ? { other: unit } : unit;
    const text = (forms[pluralCategory(language, count)] ?? forms.other).replace(
      "#",
      String(count),
    );

    if (!options?.addSuffix) {
      return text;
    }

    return ((options.comparison ?? 0) > 0 ? future : past).replace("{}", text);
  };
}

const URDU_MONTHS = [
  "جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون",
  "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر",
];

/** date-fns has no Urdu: months and relative time are all the app writes. */
const ur: Locale = {
  ...enUS,
  code: "ur",
  localize: { ...enUS.localize, month: (value) => URDU_MONTHS[value] },
  formatDistance: relativeWords("ur"),
};

const LOCALES: Record<string, Locale> = {
  ar: { ...ar, formatDistance: relativeWords("ar") },
  bn: { ...bn, formatDistance: relativeWords("bn") },
  de,
  en: enUS,
  es,
  fr,
  hi: { ...hi, formatDistance: relativeWords("hi") },
  id,
  it,
  ja,
  pt: ptBR,
  ro,
  ru,
  tr,
  ur,
  zh: zhCN,
};

const DEFAULT_PATTERNS: Record<DateStyle, string> = {
  full: "d MMMM yyyy",
  medium: "d MMM yyyy",
  dayMonth: "d MMM",
  monthYear: "LLLL yyyy",
};

const EAST_ASIAN_PATTERNS: Record<DateStyle, string> = {
  full: "yyyy年M月d日",
  medium: "yyyy年M月d日",
  dayMonth: "M月d日",
  monthYear: "yyyy年M月",
};

const PATTERNS: Record<string, Partial<Record<DateStyle, string>>> = {
  de: { full: "d. MMMM yyyy", medium: "d. MMM yyyy", dayMonth: "d. MMM" },
  es: { full: "d 'de' MMMM 'de' yyyy", monthYear: "LLLL 'de' yyyy" },
  ja: EAST_ASIAN_PATTERNS,
  pt: {
    full: "d 'de' MMMM 'de' yyyy",
    medium: "d 'de' MMM 'de' yyyy",
    dayMonth: "d 'de' MMM",
    monthYear: "LLLL 'de' yyyy",
  },
  zh: EAST_ASIAN_PATTERNS,
};

/** Scripts the monospace font of the Skia charts cannot draw. */
const NO_CHART_LETTERS = new Set(["ar", "bn", "hi", "ja", "ur", "zh"]);

const baseLanguage = (language: string): string => {
  const base = language.split("-")[0];

  return base in LOCALES ? base : "en";
};

const toDate = (date: Date | string): Date =>
  typeof date === "string" ? parseISO(date) : date;

/** Writes a date in the app language, with the order that language uses. */
export function formatDate(
  date: Date | string,
  style: DateStyle,
  language: string,
): string {
  const base = baseLanguage(language);
  const pattern = PATTERNS[base]?.[style] ?? DEFAULT_PATTERNS[style];

  return format(toDate(date), pattern, { locale: LOCALES[base] });
}

/** Writes how far a date is from now, "in 2 days" or "3 weeks ago". */
export function formatRelative(
  date: Date | string,
  language: string,
  now: Date = new Date(),
): string {
  return formatDistanceStrict(toDate(date), now, {
    addSuffix: true,
    locale: LOCALES[baseLanguage(language)],
  });
}

/** Short month for a chart label, from a "yyyy-MM" key. */
export function chartMonth(yearMonth: string, language: string): string {
  const base = baseLanguage(language);
  const pattern = NO_CHART_LETTERS.has(base) ? "M" : "LLL";

  return format(parse(yearMonth, "yyyy-MM", new Date(0)), pattern, {
    locale: LOCALES[base],
  });
}
