import type { RankedListing } from "./finance/rank";
import type { Strategy } from "./settings";

export const cashIn = (r: RankedListing, strategy: Strategy): number | null =>
  strategy === "flip" ? (r.flip.ok ? r.flip.totalInvested : null) : r.rental.ok ? r.rental.costBasis : null;

/** Listings that look profitable on price and repairs alone, and how many of those lose money after every cost. */
export function spreadTrap(ranked: RankedListing[]): { looksGood: number; losesMoney: number } {
  const good = ranked.filter((r) => r.flip.ok && r.flip.grossSpread > 0);
  return { looksGood: good.length, losesMoney: good.filter((r) => r.flip.ok && r.flip.netProfit < 0).length };
}

/** Round tick marks covering a range. */
export function ticks(low: number, high: number, count: number): number[] {
  const rough = (high - low) / count || 1;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * size).find((s) => s >= rough) ?? rough;
  const first = Math.ceil(low / step) * step;
  return Array.from({ length: Math.floor((high - first) / step + 1e-9) + 1 }, (_, i) => first + i * step);
}
