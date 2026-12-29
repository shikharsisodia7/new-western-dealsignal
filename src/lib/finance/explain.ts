import type { Settings } from "@/lib/settings";
import { money, percent, shownDifference } from "@/lib/format";
import type { RankedListing } from "./rank";

/** Distance to the next deal: the runner-up for first place, otherwise the deal one place above. */
function gapToNeighbor(ranked: RankedListing[], row: RankedListing, s: Settings) {
  if (row.rank === null || row.returnPct === null || row.dollars === null) return null;
  const inOrder = ranked.filter((r) => r.rank !== null);
  const neighbor = row.rank === 1 ? inOrder[1] : inOrder[row.rank - 2];
  if (!neighbor || neighbor.returnPct === null || neighbor.dollars === null) return null;
  const gap =
    s.rankBy === "return"
      ? `${Math.abs(shownDifference(row.returnPct, neighbor.returnPct)).toFixed(1)} points`
      : money(Math.abs(row.dollars - neighbor.dollars));
  return { text: `${gap} ${row.rank === 1 ? "ahead of" : "behind"} #${neighbor.rank}`, neighbor };
}

/** The ranking reason in a few words, such as "3.7 points ahead of #2". */
export function rankGap(ranked: RankedListing[], row: RankedListing, s: Settings): string | null {
  return gapToNeighbor(ranked, row, s)?.text ?? null;
}

/** One or two plain sentences on why a listing sits where it does, using its own numbers. */
export function explainRank(ranked: RankedListing[], id: string, s: Settings): string {
  const row = ranked.find((r) => r.listing.id === id);
  if (!row) return "This listing is not in the current set.";
  if (row.returnPct === null || row.dollars === null) {
    return `Not ranked. ${row.unrankedReason}. Get the missing figure before judging this deal.`;
  }

  const { flip, rental } = row;
  let result: string;
  if (s.strategy === "flip" && flip.ok) {
    const verb = flip.netProfit < 0 ? "loses" : "nets";
    result = `Putting in ${money(flip.totalInvested)} ${verb} ${money(Math.abs(flip.netProfit))} after every cost, a ${percent(flip.roiPct)} ROI.`;
  } else if (rental.ok) {
    result = `It costs ${money(rental.costBasis)} to buy and renovate, and leaves ${money(rental.noi)} a year after vacancy and expenses, a ${percent(rental.yieldOnCostPct)} yield on cost.`;
  } else {
    return "Not ranked.";
  }

  if (row.rank === null) return `${result} It has no rank because the sale is pending.`;

  const place = `Ranks #${row.rank} of ${ranked.filter((r) => r.rank !== null).length}.`;
  const gap = gapToNeighbor(ranked, row, s);
  return gap ? `${place} ${result} That is ${gap.text}, ${gap.neighbor.listing.address}.` : `${place} ${result}`;
}
