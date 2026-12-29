const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const count = new Intl.NumberFormat("en-US");

/** Whole dollars with a true minus sign. Gains and losses round the same way, and "-$0" never appears. */
export function money(n: number): string {
  const size = Math.round(Math.abs(n));
  return n < 0 && size > 0 ? `\u2212${usd.format(size)}` : usd.format(size);
}

export function percent(n: number, digits = 1): string {
  const text = Math.abs(n).toFixed(digits);
  return n < 0 && Number(text) !== 0 ? `\u2212${text}%` : `${text}%`;
}

export function number(n: number): string {
  return count.format(n);
}

/** A rate the user typed, shown exactly as entered: 7.5 is "7.5%", never "8%". */
export function rateText(n: number): string {
  return `${Number(n.toFixed(4))}%`;
}

/** A percentage rounded to the one decimal that people see, for comparing with a target. */
export function asShown(n: number): number {
  return Number(n.toFixed(1));
}

/** Difference between two percentages as displayed, so "47.0% to 43.5%" always reads as 3.5. */
export function shownDifference(a: number, b: number): number {
  return asShown(asShown(a) - asShown(b));
}
