import { asShown, money, rateText } from "./format";
import type { Settings } from "./settings";
import type { Listing } from "./types";
import { compareDeals, type RankedListing } from "./finance/rank";

export type SortKey = "rank" | "return" | "dollars" | "priceLow" | "priceHigh" | "newest" | "oldest";

/** Empty string means "no limit". Numbers stay as typed text so inputs behave naturally. */
export interface Filters {
  /** Free text matched against address, city, state, ZIP and ID. */
  search: string;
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
  search: "",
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
  const choices = [f.search.trim(), f.place, f.propertyType, f.status].filter((v) => v !== "").length;
  return numbers + choices + Number(f.targetOnly);
}

/** One removable label per active filter. Resetting `key` to its empty value removes it. */
export function activeFilters(f: Filters, strategy: Settings["strategy"]): { key: keyof Filters; label: string }[] {
  const flip = strategy === "flip";
  const labels: [keyof Filters, string][] = [];
  const text = (key: "search" | "place" | "propertyType" | "status", label: string) => {
    if (f[key].trim() !== "") labels.push([key, label]);
  };
  const limited = (key: (typeof NUMBER_FIELDS)[number], label: (n: number) => string) => {
    const n = limit(f[key]);
    if (n !== null) labels.push([key, label(n)]);
  };
  text("search", `\u201c${f.search.trim()}\u201d`);
  text("place", f.place);
  text("propertyType", f.propertyType);
  text("status", f.status);
  limited("minPrice", (n) => `${money(n)} and up`);
  limited("maxPrice", (n) => `Up to ${money(n)}`);
  limited("minBeds", (n) => `${n}+ beds`);
  limited("minReturn", (n) => `${flip ? "ROI" : "Yield"} at least ${rateText(n)}`);
  limited("minDollars", (n) => `${flip ? "Profit" : "NOI"} at least ${money(n)}`);
  limited("maxDays", (n) => `Listed ${n} days or less`);
  if (f.targetOnly) labels.push(["targetOnly", "Meets target"]);
  return labels.map(([key, label]) => ({ key, label }));
}

/** A 20% ROI floor is not a 20% yield floor, so limits tied to one strategy are dropped. */
export function forStrategyChange(f: Filters): Filters {
  return { ...f, minReturn: "", minDollars: "" };
}

/** Every word must appear somewhere, so "dallas ash" finds Ash streets in Dallas. */
function matchesSearch(l: Listing, search: string): boolean {
  const text = `${l.address} ${l.city} ${l.state} ${l.zip} ${l.id}`.toLowerCase();
  return search
    .toLowerCase()
    .split(/[\s,]+/)
    .every((word) => text.includes(word));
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
      matchesSearch(l, f.search) &&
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
