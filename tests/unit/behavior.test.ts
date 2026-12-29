import { describe, expect, it } from "vitest";
import { analyzeFlip } from "@/lib/finance/flip";
import { analyzeRental } from "@/lib/finance/rental";
import { explainRank } from "@/lib/finance/explain";
import { impactOf } from "@/lib/finance/impact";
import { rankListings, type RankedListing } from "@/lib/finance/rank";
import { applyFilters, countActive, forStrategyChange, isUnreadable, NO_FILTERS, type Filters } from "@/lib/filters";
import { bestOf } from "@/lib/best-of";
import { checkListing, marketContext } from "@/lib/quality";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { createWriteQueue } from "@/lib/write-queue";
import { byId, listing, listings } from "./fixtures";

const base = DEFAULT_SETTINGS.assumptions;
const hold: Settings = { ...DEFAULT_SETTINGS, strategy: "hold" };
const flips = rankListings(listings, DEFAULT_SETTINGS);
const rentals = rankListings(listings, hold);
const find = (rows: RankedListing[], id: string) => rows.find((r) => r.listing.id === id)!;
const ids = (rows: RankedListing[]) => rows.map((r) => r.listing.id);

// Round, invented inputs so each result can be worked out by hand.
// price 100,000; repairs 20,000; ARV 200,000; rent 2,000. Dallas tax 1.2%, TX insurance 1% + 20% = 1.2%.
const custom = {
  ...base,
  buyingPct: 3,
  holdingMonths: 10,
  carryMonthly: 100,
  sellingPct: 5,
  vacancyPct: 10,
  managementPct: 20,
  maintenancePct: 2,
  insuranceUpliftPct: 20,
  taxPctByCity: { ...base.taxPctByCity, "Dallas, TX": 1.2 },
  insurancePctByState: { ...base.insurancePctByState, TX: 1 },
  targetFlipRoiPct: 25,
  targetYieldPct: 5,
};
const simple = listing({
  listPrice: 100_000,
  repairEstimate: 20_000,
  arvEstimate: 200_000,
  rentEstimateMonthly: 2_000,
});

describe("every assumption reaches the result (worked by hand, no defaults)", () => {
  it("flip", () => {
    const r = analyzeFlip(simple, custom, DEFAULT_SETTINGS.scenario);
    if (!r.ok) throw new Error("unavailable");
    expect(r.buyingCosts).toBeCloseTo(3_000, 6); // 3% of 100,000
    expect(r.holdingCosts).toBeCloseTo(3_000, 6); // 10 x (100,000 x 2.4% / 12 + 100) = 10 x 300
    expect(r.sellingCosts).toBeCloseTo(10_000, 6); // 5% of 200,000
    expect(r.totalInvested).toBeCloseTo(126_000, 6);
    expect(r.netProfit).toBeCloseTo(64_000, 6);
    expect(r.roiPct).toBeCloseTo(50.79365, 4);
    expect(r.breakEvenArv).toBeCloseTo(132_631.57895, 4); // 126,000 / 0.95
    expect(r.maxOffer).toBeCloseTo(124_761.90476, 4); // (190,000 / 1.25 - 20,000 - 1,000) / 1.05 = 131,000 / 1.05
  });
  it("rental", () => {
    const r = analyzeRental(simple, custom, DEFAULT_SETTINGS.scenario);
    if (!r.ok) throw new Error("unavailable");
    expect(r.effectiveRent).toBeCloseTo(21_600, 6); // 24,000 x 90%
    expect(r.management).toBeCloseTo(4_320, 6); // 20% of 21,600
    expect(r.propertyTax).toBeCloseTo(2_400, 6);
    expect(r.insurance).toBeCloseTo(2_400, 6);
    expect(r.maintenance).toBeCloseTo(4_000, 6);
    expect(r.noi).toBeCloseTo(8_480, 6);
    expect(r.yieldOnCostPct).toBeCloseTo(6.89431, 4); // 8,480 / 123,000
    expect(r.breakEvenRent).toBeCloseTo(1_018.51852, 4); // 8,800 / 0.72 / 12
    expect(r.maxOffer).toBeCloseTo(145_242.71845, 4); // (169,600 - 20,000) / 1.03
  });
});

describe("the target test agrees with the number on screen", () => {
  it("P015 shows 7.0% and so meets a 7% target", () => {
    const row = find(rentals, "P015");
    expect(row.returnPct!.toFixed(1)).toBe("7.0");
    expect(row.returnPct).toBeLessThan(7);
    expect(row.meetsTarget).toBe(true);
  });
  it("a clearly lower return does not", () => expect(find(flips, "P010").meetsTarget).toBe(false));
});

describe("explanations, word for word", () => {
  it("first place is ahead of second", () => {
    expect(explainRank(flips, "P023", DEFAULT_SETTINGS)).toBe(
      "Ranks #1 of 25. Putting in $156,321 nets $79,199 after every cost, a 50.7% ROI. That is 3.7 points ahead of #2, 754 Mesquite Dr.",
    );
  });
  it("other places are behind the one above", () => {
    expect(explainRank(flips, "P021", DEFAULT_SETTINGS)).toContain("3.7 points behind #1, 1238 Ash Dr.");
  });
  it("a loss is called a loss", () => expect(explainRank(flips, "P010", DEFAULT_SETTINGS)).toContain("loses $55,888"));
  it("uses dollars when ranking by dollars", () => {
    const s: Settings = { ...DEFAULT_SETTINGS, rankBy: "dollars" };
    expect(explainRank(rankListings(listings, s), "P021", s)).toMatch(/That is \$[\d,]+ ahead of #2/);
  });
});

describe("impact of an assumption", () => {
  it("higher selling costs lower the typical ROI; a higher target changes nothing", () => {
    expect(impactOf(listings, DEFAULT_SETTINGS, "flip", (a) => ({ ...a, sellingPct: a.sellingPct + 1 }))).toBeLessThan(
      -0.5,
    );
    expect(impactOf(listings, DEFAULT_SETTINGS, "flip", (a) => ({ ...a, targetFlipRoiPct: 50 }))).toBe(0);
  });
});

describe("filters", () => {
  const run = (f: Partial<Filters>, rows = flips) => applyFilters(rows, { ...NO_FILTERS, ...f }, "return");
  it("minimum return", () => expect(ids(run({ minReturn: "35" }))).toEqual(["P023", "P021", "P004"]));
  it("minimum return matches the displayed number", () => expect(ids(run({ minReturn: "50.7" }))).toEqual(["P023"]));
  it("minimum dollars", () => expect(ids(run({ minDollars: "85000" }))).toEqual(["P021", "P007"]));
  it("most days listed", () => expect(run({ maxDays: "5" }).every((r) => r.listing.daysListed! <= 5)).toBe(true));
  it("most days listed keeps the right number", () => expect(run({ maxDays: "5" })).toHaveLength(5));
  it("target only", () => expect(run({ targetOnly: true }).every((r) => r.meetsTarget)).toBe(true));
  it("target only drops the rest", () => expect(run({ targetOnly: true }).length).toBeLessThan(15));
  it("type and status", () => {
    expect(run({ propertyType: "Duplex" })).toHaveLength(5);
    expect(run({ status: "Pending" })).toHaveLength(5);
  });
  it("reads 150k as 150,000", () => expect(ids(run({ maxPrice: "150k" }))).toEqual(ids(run({ maxPrice: "150000" }))));
  it.each(["$", "-", " "])("a half-typed %j filters nothing", (text) => {
    expect(run({ maxPrice: text })).toHaveLength(30);
    expect(countActive({ ...NO_FILTERS, maxPrice: text })).toBe(0);
    expect(isUnreadable(text)).toBe(false);
  });
  it("flags text it cannot read", () =>
    expect([isUnreadable("cheap"), isUnreadable("150k"), isUnreadable("")]).toEqual([true, false, false]));
  it("changing strategy drops limits that would mean something else", () => {
    const f = { ...NO_FILTERS, place: "TX", minReturn: "20", minDollars: "30000" };
    expect(forStrategyChange(f)).toEqual({ ...NO_FILTERS, place: "TX" });
  });
});

describe("comparison highlight", () => {
  it("never calls a loss the best", () => expect(bestOf([-55_888, -44_077], "high")).toBeNull());
  it("marks the best gain, the lowest cost, and nothing on a tie", () => {
    expect(bestOf([5, 9, null], "high")).toBe(9);
    expect(bestOf([5, 9], "low")).toBe(5);
    expect(bestOf([9, 9], "high")).toBeNull();
    expect(bestOf([8.212, 8.188], "high", (n) => n.toFixed(1))).toBeNull();
    expect(bestOf([5, 9], undefined)).toBeNull();
  });
});

describe("data checks", () => {
  it("does not say buyers passed on a listing that is under contract", () => {
    expect(checkListing(byId("P025"), marketContext(listings)).map((c) => c.id)).not.toContain("stale");
  });
});

describe("write queue", () => {
  const later = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** Mimics the server: a write that starts with no session creates one, once it finishes. */
  function server(failFirst: boolean) {
    let session = false;
    let created = 0;
    let calls = 0;
    return {
      created: () => created,
      write: async () => {
        const fails = failFirst && calls++ === 0;
        const hadSession = session;
        await later(5);
        if (fails) return false;
        if (!hadSession) created++;
        session = true;
        return true;
      },
    };
  }
  it.each([false, true])("creates one session for quick saves (first one fails: %s)", async (failFirst) => {
    const s = server(failFirst);
    const enqueue = createWriteQueue(false);
    await Promise.all([enqueue("a", s.write), enqueue("b", s.write), enqueue("c", s.write)]);
    expect(s.created()).toBe(1);
  });
  it("still creates one session when quick saves follow a failed first save", async () => {
    const s = server(true);
    const enqueue = createWriteQueue(false);
    await enqueue("a", s.write);
    await Promise.all([enqueue("b", s.write), enqueue("c", s.write)]);
    expect(s.created()).toBe(1);
  });
  it("keeps writes to one thing in order but lets others pass", async () => {
    const log: string[] = [];
    const step = (name: string, ms: number) => async () => (await later(ms), log.push(name), true);
    const enqueue = createWriteQueue(true);
    await Promise.all([enqueue("x", step("x1", 20)), enqueue("x", step("x2", 1)), enqueue("y", step("y1", 1))]);
    expect(log).toEqual(["y1", "x1", "x2"]);
  });
});
