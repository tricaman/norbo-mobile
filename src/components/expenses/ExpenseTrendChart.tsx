import { LineChart, type LineChartPoint } from "@/components/ui/LineChart";
import { chartMonth } from "@/i18n/format-date";
import type { ExpenseMonthBreakdown } from "@/types/expense.types";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";

interface ExpenseTrendChartProps {
  data: ExpenseMonthBreakdown[];
  currency: string;
  height?: number;
}

export function ExpenseTrendChart({
  data,
  height = 200,
}: ExpenseTrendChartProps): React.ReactElement | null {
  const { i18n } = useTranslation();

  const points = useMemo<LineChartPoint[]>(
    () =>
      data.map((d) => ({
        value: d.amount,
        xLabel: chartMonth(d.month, i18n.language),
      })),
    [data, i18n.language],
  );

  if (points.length === 0) return null;

  return <LineChart points={points} height={height} zeroBaseline />;
}
