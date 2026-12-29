import type { Listing } from "./types";
import type { Scenario } from "./finance/assumptions";
import { rankListings, type RankedListing } from "./finance/rank";
import type { Settings } from "./settings";

export const REPAIR_STEPS = [0, 10, 20, 30, 50];
export const VALUE_STEPS = [5, 0, -5, -10, -15, -20];

export interface Cell {
  repairPct: number;
  valuePct: number;
  scenario: Scenario;
  result: RankedListing;
}

/** Returns for one listing at each mix of repair overrun and lower ARV (flip) or rent (rental). */
export function sensitivity(listing: Listing, settings: Settings): Cell[][] {
  const key = settings.strategy === "flip" ? "arvPct" : "rentPct";
  return REPAIR_STEPS.map((repairPct) =>
    VALUE_STEPS.map((valuePct) => {
      const scenario = { ...settings.scenario, repairPct, [key]: valuePct };
      return { repairPct, valuePct, scenario, result: rankListings([listing], { ...settings, scenario })[0] };
    }),
  );
}
