/**
 * Text of a chart's vertical axis label.
 *
 * @param value - Value the label marks.
 * @param step - Distance between two labels: under one unit, whole numbers would repeat.
 * @returns The value shortened for the axis.
 */
export function axisLabel(value: number, step: number): string {
  if (value >= 1000) {
    return `${Math.round(value / 1000)}k`;
  }

  if ((value < 10 || step < 1) && value !== Math.round(value)) {
    return value.toFixed(1);
  }

  return Math.round(value).toString();
}
