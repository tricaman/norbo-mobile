import { queryClient } from "@/app/_layout";
import { expenseCurrency } from "@/components/expenses/money";
import { expensesApi } from "@/services/expenses.api";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { getLocales } from "expo-localization";

const allExpenses = queryOptions({
  queryKey: ["expenses-summary", { period: "all" }],
  queryFn: () => expensesApi.summary({ period: "all" }).then((r) => r.data),
});

const regionCurrency = (): string | null => getLocales()[0]?.currencyCode ?? null;

/** Currency to show where there is no amount yet that carries its own. */
export function useExpenseCurrency(): string {
  const { data } = useQuery(allExpenses);

  return expenseCurrency(data?.total, regionCurrency());
}

/**
 * Currency to save a new expense in. Waits for the expenses already there:
 * the server adds amounts up without converting them, so two currencies in
 * one account would give a wrong total.
 */
export async function getExpenseCurrency(): Promise<string> {
  const { total } = await queryClient.ensureQueryData(allExpenses);

  return expenseCurrency(total, regionCurrency());
}
