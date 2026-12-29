import type { Listing } from "./types";
import { money, number, percent } from "./format";

export interface Check {
  id: string;
  /** "data": the record itself looks wrong. "deal": the record is plausible but carries risk. */
  kind: "data" | "deal";
  title: string;
  detail: string;
}

export interface MarketContext {
  medianArvPerSqft: number | null;
}

export const THRESHOLDS = {
  newStatusMaxDays: 30,
  arvPerSqftMultiple: 2,
  minSqftPerBed: 250,
  rentToPricePct: 2,
  arvToPrice: 1.75,
  staleDays: 60,
  leadPaintYear: 1978,
} as const;

const known = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

export function marketContext(listings: Listing[]): MarketContext {
  const values = listings
    .flatMap((l) => (known(l.arvEstimate) && known(l.sqft) ? [l.arvEstimate / l.sqft] : []))
    .sort((a, b) => a - b);
  if (values.length === 0) return { medianArvPerSqft: null };
  const mid = Math.floor(values.length / 2);
  const medianArvPerSqft = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  return { medianArvPerSqft };
}

export function checkListing(l: Listing, market: MarketContext): Check[] {
  const checks: Check[] = [];
  const add = (kind: Check["kind"], id: string, title: string, detail: string) =>
    checks.push({ kind, id, title, detail });
  const T = THRESHOLDS;

  const facts: [string, number | null][] = [
    ["bedrooms", l.beds],
    ["bathrooms", l.baths],
    ["square footage", l.sqft],
    ["year built", l.yearBuilt],
  ];
  const missing = facts.filter(([, v]) => !known(v)).map(([name]) => name);
  if (l.daysListed === null) missing.push("days listed");
  if (missing.length > 0) {
    add("data", "missing", "Missing facts", `The record has no usable ${missing.join(", ")}.`);
  }

  if (l.status === "New" && l.daysListed !== null && l.daysListed > T.newStatusMaxDays) {
    add(
      "data",
      "status-age",
      `Marked New after ${l.daysListed} days`,
      "Status and days listed disagree. Confirm it is still for sale, and ask why it has not sold.",
    );
  }
  if (known(l.arvEstimate) && known(l.listPrice) && l.arvEstimate / l.listPrice >= T.arvToPrice) {
    const times = (l.arvEstimate / l.listPrice).toFixed(1);
    const share =
      l.repairEstimate === null
        ? ""
        : ` on a repair budget of ${percent((l.repairEstimate / l.arvEstimate) * 100, 0)} of ARV`;
    add(
      "data",
      "arv-leap",
      `Repaired value is ${times}x the price`,
      `The return depends on ARV rising from ${money(l.listPrice)} to ${money(l.arvEstimate)}${share}. Check it against recent nearby sales.`,
    );
  }
  if (known(l.arvEstimate) && known(l.sqft) && market.medianArvPerSqft !== null) {
    const perSqft = l.arvEstimate / l.sqft;
    if (perSqft >= market.medianArvPerSqft * T.arvPerSqftMultiple) {
      add(
        "data",
        "arv-per-sqft",
        `ARV of ${money(perSqft)} per sqft`,
        `The median across these listings is ${money(market.medianArvPerSqft)}. The ARV or the square footage may be wrong.`,
      );
    }
  }
  if (known(l.sqft) && known(l.beds) && l.sqft / l.beds < T.minSqftPerBed) {
    add(
      "data",
      "sqft-per-bed",
      `${l.beds} beds in ${number(l.sqft)} sqft`,
      `That is ${number(Math.round(l.sqft / l.beds))} sqft per bedroom for the whole house. Confirm the size and layout.`,
    );
  }
  if (known(l.beds) && known(l.baths) && l.beds >= 4 && l.baths <= 1) {
    add(
      "data",
      "beds-baths",
      `${l.beds} beds with ${l.baths} bath`,
      "Unusual layout. It could be a data error, or a bathroom the repair budget needs to cover.",
    );
  }
  if (known(l.rentEstimateMonthly) && known(l.listPrice)) {
    const ratio = (l.rentEstimateMonthly / l.listPrice) * 100;
    if (ratio >= T.rentToPricePct) {
      add(
        "data",
        "rent-ratio",
        `Rent is ${ratio.toFixed(1)}% of price each month`,
        "Few rentals reach 2%. Check the rent against local comparables before relying on the yield.",
      );
    }
  }

  if (l.status !== "Pending" && l.daysListed !== null && l.daysListed >= T.staleDays) {
    add(
      "deal",
      "stale",
      `On the market ${l.daysListed} days`,
      "Other buyers have passed. There may be a problem, or room to negotiate.",
    );
  }
  if (known(l.yearBuilt) && l.yearBuilt < T.leadPaintYear) {
    add(
      "deal",
      "pre-1978",
      `Built in ${l.yearBuilt}`,
      "Homes from before 1978 may contain lead paint, which adds cost and rules to renovation.",
    );
  }
  return checks;
}
