import type { Listing } from "@/lib/types";
import type { Settings, Strategy } from "@/lib/settings";
import type { Assumptions } from "./assumptions";
import { rankListings } from "./rank";

function medianReturn(listings: Listing[], settings: Settings): number | null {
  const values = rankListings(listings, settings)
    .flatMap((r) => (r.rank !== null && r.returnPct !== null ? [r.returnPct] : []))
    .sort((a, b) => a - b);
  if (values.length === 0) return null;
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

/** Points the median available listing's return moves when one assumption changes. */
export function impactOf(
  listings: Listing[],
  settings: Settings,
  strategy: Strategy,
  change: (a: Assumptions) => Assumptions,
): number | null {
  const current = { ...settings, strategy };
  const before = medianReturn(listings, current);
  const after = medianReturn(listings, { ...current, assumptions: change(settings.assumptions) });
  return before === null || after === null ? null : after - before;
}
