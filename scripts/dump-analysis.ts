/** Prints the app's own numbers for every listing, for scripts/verify_finance.py to check. */
import raw from "../data/properties.json";
import { listingSchema } from "../src/lib/listing-schema";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import { rankListings } from "../src/lib/finance/rank";

const listings = raw.map((r) => listingSchema.parse(r));
const stress = { repairPct: 20, arvPct: -10, rentPct: -10, vacancyPts: 5 };

const out = Object.fromEntries(
  [
    ["flip", DEFAULT_SETTINGS],
    ["hold", { ...DEFAULT_SETTINGS, strategy: "hold" as const }],
    ["flip_stress", { ...DEFAULT_SETTINGS, scenario: stress }],
    ["hold_stress", { ...DEFAULT_SETTINGS, strategy: "hold" as const, scenario: stress }],
  ].map(([name, settings]) => [
    name,
    rankListings(listings, settings as typeof DEFAULT_SETTINGS).map((r) => ({
      id: r.listing.id,
      rank: r.rank,
      flip: r.flip,
      rental: r.rental,
    })),
  ]),
);
console.log(JSON.stringify(out));
