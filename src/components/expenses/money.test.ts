import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  currencySymbol,
  expenseCurrency,
  formatCurrency,
  parseAmount,
} from "./money.ts";

describe("parseAmount", () => {
  it("reads both decimal separators", () => {
    assert.equal(parseAmount("12,50"), 12.5);
    assert.equal(parseAmount("12.50"), 12.5);
    assert.equal(parseAmount(" 7 "), 7);
  });

  it("is not a number for an empty or wrong text", () => {
    assert.ok(Number.isNaN(parseAmount("")));
    assert.ok(Number.isNaN(parseAmount("abc")));
  });
});

describe("expenseCurrency", () => {
  it("keeps the currency already in use", () => {
    assert.equal(expenseCurrency({ amount: 40, currency: "EUR" }, "USD"), "EUR");
  });

  it("starts from the phone's region", () => {
    assert.equal(expenseCurrency({ amount: 0, currency: "EUR" }, "INR"), "INR");
    assert.equal(expenseCurrency(undefined, "BRL"), "BRL");
  });

  it("falls back to euros when the region has no currency", () => {
    assert.equal(expenseCurrency(undefined, null), "EUR");
  });
});

describe("formatCurrency", () => {
  it("follows the app language", () => {
    assert.equal(formatCurrency(12.5, "EUR", "it"), "12,50\u00a0€");
    assert.equal(formatCurrency(1200, "INR", "hi-IN"), "₹1,200");
    assert.equal(formatCurrency(40, "BRL", "pt-BR"), "R$\u00a040");
  });

  it("keeps Latin digits, like the rest of the app", () => {
    for (const language of ["ar", "bn-BD", "ur", "hi-IN"]) {
      assert.match(formatCurrency(345, "EUR", language), /345/);
    }
  });

  it("still writes the amount for a currency code nobody knows", () => {
    assert.equal(formatCurrency(3, "??", "en"), "3.00 ??");
  });
});

describe("currencySymbol", () => {
  it("is the sign the language uses", () => {
    assert.equal(currencySymbol("EUR", "it"), "€");
    assert.equal(currencySymbol("INR", "hi-IN"), "₹");
    assert.equal(currencySymbol("BRL", "pt-BR"), "R$");
  });
});
