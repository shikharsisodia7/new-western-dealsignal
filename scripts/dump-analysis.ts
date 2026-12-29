/** Prints the app's own numbers for every listing, for scripts/verify_finance.py to check. */
import raw from "../data/properties.json";
import { listingSchema } from "../src/lib/listing-schema";
import type { Assumptions } from "../src/lib/finance/assumptions";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import { rankListings } from "../src/lib/finance/rank";

const listings = raw.map((r) => listingSchema.parse(r));
const stress = { repairPct: 20, arvPct: -10, rentPct: -10, vacancyPts: 5 };

// Every assumption differs from its default, so one that is ignored cannot go unnoticed.
const d = DEFAULT_SETTINGS.assumptions;
const plusHalf = <K extends string>(rates: Record<K, number>) =>
  Object.fromEntries(Object.entries<number>(rates).map(([k, v]) => [k, v + 0.5])) as Record<K, number>;
const altered: Assumptions = {
  buyingPct: 3,
  holdingMonths: 9,
  carryMonthly: 650,
  sellingPct: 6.5,
  vacancyPct: 11,
  managementPct: 7,
  maintenancePct: 1.75,
  insuranceUpliftPct: 40,
  taxPctByCity: plusHalf(d.taxPctByCity),
  insurancePctByState: plusHalf(d.insurancePctByState),
  targetFlipRoiPct: 15,
  targetYieldPct: 6,
};

const sets = { default: d, altered };
const scenarios = { baseline: DEFAULT_SETTINGS.scenario, stress };

const runs = Object.entries(sets).flatMap(([set, assumptions]) =>
  Object.entries(scenarios).flatMap(([scenario, shock]) =>
    (["flip", "hold"] as const).flatMap((strategy) =>
      (["return", "dollars"] as const).map((rankBy) => ({
        set,
        scenario,
        strategy,
        rankBy,
        results: rankListings(listings, { strategy, rankBy, assumptions, scenario: shock }).map((r) => ({
          id: r.listing.id,
          rank: r.rank,
          meetsTarget: r.meetsTarget,
          flip: r.flip,
          rental: r.rental,
        })),
      })),
    ),
  ),
);
console.log(JSON.stringify(runs));
