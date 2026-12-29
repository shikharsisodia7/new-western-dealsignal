import type { RankedListing } from "./finance/rank";
import type { Strategy } from "./settings";

export type StepKind = "income" | "cost" | "subtotal" | "result";

/** One bar, running between two running totals. */
export interface Step {
  id: string;
  kind: StepKind;
  from: number;
  to: number;
}

type Item = [id: string, kind: StepKind, amount: number];

/** Costs hang from the running total. Subtotals and results are drawn from zero. */
function run(items: Item[]): Step[] {
  let total = 0;
  return items.map(([id, kind, amount]) => {
    if (kind === "subtotal" || kind === "result") return { id, kind, from: 0, to: amount };
    const from = total;
    total += kind === "cost" ? -amount : amount;
    return { id, kind, from, to: total };
  });
}

export function waterfall(row: RankedListing, strategy: Strategy): Step[] {
  if (strategy === "flip") {
    const f = row.flip;
    if (!f.ok) return [];
    return run([
      ["arv", "income", f.arv],
      ["price", "cost", f.purchasePrice],
      ["repairs", "cost", f.repairs],
      ["spread", "subtotal", f.grossSpread],
      ["buying", "cost", f.buyingCosts],
      ["holding", "cost", f.holdingCosts],
      ["selling", "cost", f.sellingCosts],
      ["profit", "result", f.netProfit],
    ]);
  }
  const r = row.rental;
  if (!r.ok) return [];
  return run([
    ["rent", "income", r.scheduledRent],
    ["vacancy", "cost", r.vacancyLoss],
    ["effective", "subtotal", r.effectiveRent],
    ["management", "cost", r.management],
    ["tax", "cost", r.propertyTax],
    ["insurance", "cost", r.insurance],
    ["maintenance", "cost", r.maintenance],
    ["noi", "result", r.noi],
  ]);
}

/** Left edge and width of a bar as percentages, on one scale shared by every step. */
export function place(step: Step, steps: Step[]): { left: number; width: number } {
  const ends = steps.flatMap((s) => [s.from, s.to]);
  const low = Math.min(0, ...ends);
  const span = Math.max(0, ...ends) - low || 1;
  const start = Math.min(step.from, step.to);
  return { left: ((start - low) / span) * 100, width: (Math.abs(step.to - step.from) / span) * 100 };
}
