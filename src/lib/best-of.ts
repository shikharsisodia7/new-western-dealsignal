/**
 * The best value for the investor. Null for a tie, or when even the best is a loss.
 * Values that print the same count as a tie, so the page never picks a winner the visitor cannot see.
 */
export function bestOf(
  values: (number | null)[],
  better: "high" | "low" | undefined,
  format: (n: number) => string = String,
): number | null {
  const known = values.filter((v) => v !== null);
  if (!better || known.length < 2) return null;
  const best = better === "high" ? Math.max(...known) : Math.min(...known);
  return best < 0 || known.filter((v) => format(v) === format(best)).length > 1 ? null : best;
}
