import type { RankedListing } from "./finance/rank";
import type { Strategy } from "./settings";

export type Part = "price" | "repairs" | "costs" | "gain" | "loss";

export interface Slice {
  part: Part;
  label: string;
  value: number;
}

export interface MoneySplit {
  incomeLabel: string;
  income: number;
  costs: Slice[];
  /** What is left after costs: a gain, or the size of the loss. */
  remainder: Slice;
  /** Slices to draw. On a loss, costs stop where income runs out and the loss follows. */
  drawn: Slice[];
}

function build(incomeLabel: string, income: number, left: number, names: [string, string], costs: Slice[]): MoneySplit {
  const remainder: Slice = {
    part: left < 0 ? "loss" : "gain",
    label: left < 0 ? names[1] : names[0],
    value: Math.abs(left),
  };
  const covered = costs.map((cost, i) => {
    const before = costs.slice(0, i).reduce((sum, c) => sum + c.value, 0);
    return { ...cost, value: Math.min(cost.value, Math.max(income - before, 0)) };
  });
  return { incomeLabel, income, costs, remainder, drawn: [...covered, remainder].filter((s) => s.value > 0) };
}

/** Where each dollar of resale value (flip) or yearly rent (rental) goes. */
export function splitMoney(row: RankedListing, strategy: Strategy): MoneySplit | null {
  if (strategy === "flip") {
    if (!row.flip.ok) return null;
    const f = row.flip;
    return build(
      "Resale value",
      f.arv,
      f.netProfit,
      ["Profit", "Loss"],
      [
        { part: "price", label: "Price", value: f.purchasePrice },
        { part: "repairs", label: "Repairs", value: f.repairs },
        { part: "costs", label: "Buying, holding, selling", value: f.buyingCosts + f.holdingCosts + f.sellingCosts },
      ],
    );
  }
  if (!row.rental.ok) return null;
  const r = row.rental;
  return build(
    "Yearly rent",
    r.scheduledRent,
    r.noi,
    ["NOI", "Shortfall"],
    [
      { part: "price", label: "Tax and insurance", value: r.propertyTax + r.insurance },
      { part: "repairs", label: "Upkeep and management", value: r.maintenance + r.management },
      { part: "costs", label: "Vacancy", value: r.vacancyLoss },
    ],
  );
}
