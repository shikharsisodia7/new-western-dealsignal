import { asShown } from "./format";
import type { Settings } from "./settings";
import { compareDeals, type RankedListing } from "./finance/rank";

export type SortKey = "rank" | "return" | "dollars" | "priceLow" | "priceHigh" | "newest" | "oldest";

/** Empty string means "no limit". Numbers stay as typed text so inputs behave naturally. */
export interface Filters {
  /** "TX" for a whole state, or "Dallas, TX" for one city. */
  place: string;
  minPrice: string;
  maxPrice: string;
  propertyType: string;
  minBeds: string;
  minDollars: string;
  minReturn: string;
  maxDays: string;
  status: string;
  targetOnly: boolean;
  sort: SortKey;
}

export const NO_FILTERS: Filters = {
  place: "",
  minPrice: "",
  maxPrice: "",
  propertyType: "",
  minBeds: "",
  minDollars: "",
  minReturn: "",
  maxDays: "",
  status: "",
  targetOnly: false,
  sort: "rank",
};

const NUMBER_FIELDS = ["minPrice", "maxPrice", "minBeds", "minDollars", "minReturn", "maxDays"] as const;

const tidy = (text: string) =>
  text
    .replace(/[$,%\s]/g, "")
    .replace("\u2212", "-")
    .toLowerCase();

/** Reads "$150,000", "150k" or "1.2m". Null when empty, half-typed or not a number. */
function limit(text: string): number | null {
  const match = /^(-?\d*\.?\d+)\.?([km]?)$/.exec(tidy(text));
  if (!match) return null;
  return Number(match[1]) * { "": 1, k: 1_000, m: 1_000_000 }[match[2] as "" | "k" | "m"];
}

/** True for text that is not a number and is not on its way to being one, such as "cheap". */
export function isUnreadable(text: string): boolean {
  return limit(text) === null && !["", "-", ".", "-."].includes(tidy(text));
}

export function countActive(f: Filters): number {
  const numbers = NUMBER_FIELDS.filter((k) => limit(f[k]) !== null).length;
  const choices = [f.place, f.propertyType, f.status].filter((v) => v !== "").length;
  return numbers + choices + Number(f.targetOnly);
}

/** A 20% ROI floor is not a 20% yield floor, so limits tied to one strategy are dropped. */
export function forStrategyChange(f: Filters): Filters {
  return { ...f, minReturn: "", minDollars: "" };
}

/** A listing whose value is unknown cannot satisfy a limit, so it is filtered out. */
const atLeast = (v: number | null, min: number | null) => min === null || (v !== null && v >= min);
const atMost = (v: number | null, max: number | null) => max === null || (v !== null && v <= max);

const nullsLast = (a: number | null, b: number | null, direction: 1 | -1) =>
  a === null || b === null ? Number(a === null) - Number(b === null) : (a - b) * direction;

export function applyFilters(rows: RankedListing[], f: Filters, rankBy: Settings["rankBy"]): RankedListing[] {
  const [minPrice, maxPrice, minBeds, minDollars, minReturn, maxDays] = NUMBER_FIELDS.map((k) => limit(f[k]));

  const kept = rows.filter(({ listing: l, ...r }) => {
    const inPlace = f.place === "" || f.place === l.state || f.place === `${l.city}, ${l.state}`;
    return (
      inPlace &&
      (f.propertyType === "" || f.propertyType === l.propertyType) &&
      (f.status === "" || f.status === l.status) &&
      (!f.targetOnly || r.meetsTarget) &&
      atLeast(l.listPrice, minPrice) &&
      atMost(l.listPrice, maxPrice) &&
      atLeast(l.beds, minBeds) &&
      atLeast(r.dollars, minDollars) &&
      atLeast(r.returnPct === null ? null : asShown(r.returnPct), minReturn) &&
      atMost(l.daysListed, maxDays)
    );
  });

  const compare: Record<SortKey, (a: RankedListing, b: RankedListing) => number> = {
    rank: (a, b) => nullsLast(a.rank, b.rank, 1) || compareDeals(a, b, rankBy),
    return: (a, b) => compareDeals(a, b, "return"),
    dollars: (a, b) => compareDeals(a, b, "dollars"),
    priceLow: (a, b) => nullsLast(a.listing.listPrice, b.listing.listPrice, 1),
    priceHigh: (a, b) => nullsLast(a.listing.listPrice, b.listing.listPrice, -1),
    newest: (a, b) => nullsLast(a.listing.daysListed, b.listing.daysListed, 1),
    oldest: (a, b) => nullsLast(a.listing.daysListed, b.listing.daysListed, -1),
  };
  return kept.sort(compare[f.sort]);
}
