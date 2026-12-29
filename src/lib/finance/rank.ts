import type { Listing } from "@/lib/types";
import { asShown } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import { analyzeFlip, type FlipAnalysis } from "./flip";
import { analyzeRental, type RentalAnalysis } from "./rental";
import type { Unavailable } from "./inputs";

export interface RankedListing {
  listing: Listing;
  flip: FlipAnalysis | Unavailable;
  rental: RentalAnalysis | Unavailable;
  /** ROI or yield on cost for the active strategy. */
  returnPct: number | null;
  /** Net profit or annual NOI for the active strategy. */
  dollars: number | null;
  maxOffer: number | null;
  meetsTarget: boolean;
  rank: number | null;
  unrankedReason: string | null;
}

function evaluate(listing: Listing, s: Settings): RankedListing {
  const flip = analyzeFlip(listing, s.assumptions, s.scenario);
  const rental = analyzeRental(listing, s.assumptions, s.scenario);
  const base = { listing, flip, rental, rank: null };
  const active = s.strategy === "flip" ? flip : rental;

  if (!active.ok) {
    const unrankedReason = active.problems.join(". ");
    return { ...base, returnPct: null, dollars: null, maxOffer: null, meetsTarget: false, unrankedReason };
  }

  const isFlip = "roiPct" in active;
  const returnPct = isFlip ? active.roiPct : active.yieldOnCostPct;
  const dollars = isFlip ? active.netProfit : active.noi;
  const target = isFlip ? s.assumptions.targetFlipRoiPct : s.assumptions.targetYieldPct;
  return {
    ...base,
    returnPct,
    dollars,
    maxOffer: active.maxOffer,
    meetsTarget: asShown(returnPct) >= target && dollars >= 0,
    unrankedReason: listing.status === "Pending" ? "Pending sale" : null,
  };
}

const descending = (a: number | null, b: number | null) =>
  (b ?? Number.NEGATIVE_INFINITY) === (a ?? Number.NEGATIVE_INFINITY)
    ? 0
    : (b ?? Number.NEGATIVE_INFINITY) - (a ?? Number.NEGATIVE_INFINITY);

/** Best first: the chosen measure, then the other measure, then ID so order is always stable. */
export function compareDeals(a: RankedListing, b: RankedListing, rankBy: Settings["rankBy"]): number {
  const byReturn = descending(a.returnPct, b.returnPct);
  const byDollars = descending(a.dollars, b.dollars);
  const [first, second] = rankBy === "return" ? [byReturn, byDollars] : [byDollars, byReturn];
  return first || second || a.listing.id.localeCompare(b.listing.id);
}

/**
 * Every listing, best first. Only available listings with complete inputs get a rank number.
 * Suspicious data never changes the order; it is flagged beside the result instead.
 */
export function rankListings(listings: Listing[], settings: Settings): RankedListing[] {
  let next = 1;
  return listings
    .map((l) => evaluate(l, settings))
    .sort((a, b) => compareDeals(a, b, settings.rankBy))
    .map((r) => (r.unrankedReason === null ? { ...r, rank: next++ } : r));
}
