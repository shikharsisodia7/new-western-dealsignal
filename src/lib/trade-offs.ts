import type { RankedListing } from "./finance/rank";
import { asShown, money, percent } from "./format";
import type { Strategy } from "./settings";

export interface TradeOff {
  title: string;
  winner: string;
  detail: string;
}

interface Question {
  title: string;
  value: (r: RankedListing) => number | null;
  /** Rounds to what people see, so two deals that look equal are never split. */
  shown: (n: number) => number;
  detail: (n: number) => string;
}

const QUESTIONS: Record<Strategy, Question[]> = {
  flip: [
    {
      title: "Most profit per dollar",
      value: (r) => (r.flip.ok ? r.flip.roiPct : null),
      shown: asShown,
      detail: (n) => `${percent(n)} ROI`,
    },
    {
      title: "Most profit in total",
      value: (r) => (r.flip.ok ? r.flip.netProfit : null),
      shown: Math.round,
      detail: (n) => `${money(n)} net profit`,
    },
    {
      title: "Most room for a low sale",
      value: (r) => (r.flip.ok ? r.flip.arvCushionPct : null),
      shown: asShown,
      detail: (n) => `ARV can fall ${percent(n)} before a loss`,
    },
  ],
  hold: [
    {
      title: "Most income per dollar",
      value: (r) => (r.rental.ok ? r.rental.yieldOnCostPct : null),
      shown: asShown,
      detail: (n) => `${percent(n)} yield on cost`,
    },
    {
      title: "Most income in total",
      value: (r) => (r.rental.ok ? r.rental.noi : null),
      shown: Math.round,
      detail: (n) => `${money(n)} NOI a year`,
    },
    {
      title: "Most room for lower rent",
      value: (r) =>
        r.rental.ok && r.rental.breakEvenRent !== null && r.rental.monthlyRent > 0
          ? (1 - r.rental.breakEvenRent / r.rental.monthlyRent) * 100
          : null,
      shown: asShown,
      detail: (n) => `Rent can fall ${percent(n)} before a loss`,
    },
  ],
};

/** What each compared deal is best at. A loss never wins, and a tie has no winner. */
export function tradeOffs(rows: RankedListing[], strategy: Strategy): TradeOff[] {
  return QUESTIONS[strategy].map(({ title, value, shown, detail }) => {
    const known = rows.flatMap((row) => {
      const n = value(row);
      return n === null ? [] : [{ row, n: shown(n) }];
    });
    const best = Math.max(...known.map((k) => k.n));
    const winners = known.filter((k) => k.n === best);
    if (known.length === 0) return { title, winner: "Unknown", detail: "The figures are missing" };
    if (best <= 0) return { title, winner: "None of them", detail: "Every one loses money" };
    if (winners.length > 1) return { title, winner: "A tie", detail: detail(best) };
    return { title, winner: winners[0].row.listing.address, detail: detail(best) };
  });
}
