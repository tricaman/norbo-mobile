/** Reads an amount typed with either decimal separator: "12,50" or "12.50". */
export function parseAmount(text: string): number {
  return parseFloat(text.replace(",", "."));
}

/**
 * Currency for a new expense: the one already in use, so totals keep adding
 * up, or the one of the phone's region when there is no expense yet.
 */
export function expenseCurrency(
  total: { amount: number; currency: string } | undefined,
  regionCurrency: string | null | undefined,
): string {
  if (total && total.amount > 0) {
    return total.currency;
  }

  return regionCurrency ?? "EUR";
}

/** Writes an amount the way the app language does, always in Latin digits. */
export function formatCurrency(
  amount: number,
  currency: string,
  language: string,
): string {
  try {
    return new Intl.NumberFormat(`${language}-u-nu-latn`, {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** The sign of a currency, "€" or "R$", as the app language writes it. */
export function currencySymbol(currency: string, language: string): string {
  return formatCurrency(0, currency, language).replaceAll(/[\d\s]/g, "");
}
