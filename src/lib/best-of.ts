/** The single best value for the investor, or null for a tie, or when even the best is a loss. */
export function bestOf(values: (number | null)[], better: "high" | "low" | undefined): number | null {
  const known = values.filter((v) => v !== null);
  if (!better || known.length < 2) return null;
  const best = better === "high" ? Math.max(...known) : Math.min(...known);
  return best < 0 || known.filter((v) => v === best).length > 1 ? null : best;
}
