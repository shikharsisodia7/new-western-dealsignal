import { describe, expect, it } from "vitest";
import { analyzeFlip } from "@/lib/finance/flip";
import { analyzeRental } from "@/lib/finance/rental";
import { DEFAULT_ASSUMPTIONS, NO_SCENARIO, type Assumptions } from "@/lib/finance/assumptions";
import { byId, listing, listings } from "./fixtures";

const A = DEFAULT_ASSUMPTIONS;
const S = NO_SCENARIO;

function flip(l = listing(), a: Assumptions = A, s = S) {
  const r = analyzeFlip(l, a, s);
  if (!r.ok) throw new Error(`unavailable: ${r.problems.join(", ")}`);
  return r;
}
function rental(l = listing(), a: Assumptions = A, s = S) {
  const r = analyzeRental(l, a, s);
  if (!r.ok) throw new Error(`unavailable: ${r.problems.join(", ")}`);
  return r;
}

// P021, Dallas TX: price 189,000; repairs 27,000; ARV 360,000; rent 3,840/mo.
// Every expected number below was worked out by hand from the stated rates.
describe("flip: P021 worked by hand", () => {
  it("gross spread = 360,000 - 189,000 - 27,000", () => {
    expect(flip().grossSpread).toBe(144_000);
  });
  it("buying costs = 2% of 189,000", () => {
    expect(flip().buyingCosts).toBeCloseTo(3_780, 6);
  });
  it("holding = 6 x (189,000 x (1.45% + 1.53% x 1.25) / 12 + 400)", () => {
    expect(flip().holdingCosts).toBeCloseTo(5_577.5625, 6);
  });
  it("total invested = price + repairs + buying + holding", () => {
    expect(flip().totalInvested).toBeCloseTo(225_357.5625, 6);
  });
  it("selling = 8% of 360,000", () => {
    expect(flip().sellingCosts).toBeCloseTo(28_800, 6);
  });
  it("net profit = 360,000 - 225,357.56 - 28,800", () => {
    expect(flip().netProfit).toBeCloseTo(105_842.4375, 6);
  });
  it("ROI = 105,842.44 / 225,357.56", () => {
    expect(flip().roiPct).toBeCloseTo(46.96644, 4);
  });
});

describe("rental: P021 worked by hand", () => {
  it("scheduled rent = 3,840 x 12", () => {
    expect(rental().scheduledRent).toBe(46_080);
  });
  it("effective rent = 46,080 x (1 - 8%)", () => {
    expect(rental().effectiveRent).toBeCloseTo(42_393.6, 6);
  });
  it("itemizes operating expenses", () => {
    const r = rental();
    expect(r.management).toBeCloseTo(4_239.36, 6);
    expect(r.propertyTax).toBeCloseTo(5_220, 6);
    expect(r.insurance).toBeCloseTo(6_885, 6);
    expect(r.maintenance).toBeCloseTo(3_600, 6);
    expect(r.operatingExpenses).toBeCloseTo(19_944.36, 6);
  });
  it("NOI = 42,393.60 - 19,944.36", () => {
    expect(rental().noi).toBeCloseTo(22_449.24, 6);
  });
  it("cost basis excludes holding costs: 189,000 + 27,000 + 3,780", () => {
    expect(rental().costBasis).toBeCloseTo(219_780, 6);
  });
  it("yields", () => {
    expect(rental().grossYieldPct).toBeCloseTo(20.96642, 4);
    expect(rental().yieldOnCostPct).toBeCloseTo(10.21442, 4);
  });
});

describe("decision numbers solve the formulas backwards", () => {
  it("buying a flip at the max offer earns exactly the target ROI", () => {
    for (const l of listings) {
      const max = flip(l).maxOffer;
      expect(flip({ ...l, listPrice: max }).roiPct).toBeCloseTo(A.targetFlipRoiPct, 6);
    }
  });
  it("selling at the break-even value earns exactly zero", () => {
    for (const l of listings) {
      expect(flip({ ...l, arvEstimate: flip(l).breakEvenArv }).netProfit).toBeCloseTo(0, 5);
    }
  });
  it("buying a rental at the max offer earns exactly the target yield", () => {
    for (const l of listings) {
      const max = rental(l).maxOffer;
      if (max > 0) expect(rental({ ...l, listPrice: max }).yieldOnCostPct).toBeCloseTo(A.targetYieldPct, 6);
    }
  });
  it("renting at the break-even rent earns exactly zero NOI", () => {
    const rent = rental().breakEvenRent;
    expect(rent).not.toBeNull();
    expect(rental(listing({ rentEstimateMonthly: rent })).noi).toBeCloseTo(0, 6);
  });
});

describe("scenarios", () => {
  it("repairs +20% adds exactly 20% of the repair estimate to cost", () => {
    const s = { ...S, repairPct: 20 };
    expect(flip(listing(), A, s).netProfit).toBeCloseTo(105_842.4375 - 5_400, 6);
    expect(rental(listing(), A, s).costBasis).toBeCloseTo(219_780 + 5_400, 6);
  });
  it("ARV -10% lowers profit by 36,000 less the 8% selling cost saved", () => {
    expect(flip(listing(), A, { ...S, arvPct: -10 }).netProfit).toBeCloseTo(105_842.4375 - 36_000 * 0.92, 6);
  });
  it("rent -10% flows through vacancy and management", () => {
    expect(rental(listing(), A, { ...S, rentPct: -10 }).noi).toBeCloseTo(22_449.24 - 4_608 * 0.92 * 0.9, 6);
  });
  it("vacancy scenario adds points to the baseline rate", () => {
    expect(rental(listing(), A, { ...S, vacancyPts: 5 }).vacancyLoss).toBeCloseTo(46_080 * 0.13, 6);
  });
  it("an ARV shock never improves a rental", () => {
    for (const l of listings) {
      expect(rental(l, A, { ...S, arvPct: -30 }).yieldOnCostPct).toBe(rental(l).yieldOnCostPct);
    }
  });
  it("combined vacancy cannot exceed 100%", () => {
    const r = rental(listing(), { ...A, vacancyPct: 50 }, { ...S, vacancyPts: 80 });
    expect(r.effectiveRent).toBe(0);
    expect(r.noi).toBeLessThan(0);
    expect(r.breakEvenRent).toBeNull();
  });
});

describe("negative results are results, not missing data", () => {
  it("P010 costs more than it will resell for", () => {
    const r = flip(byId("P010"));
    expect(r.grossSpread).toBe(-22_000);
    expect(r.netProfit).toBeLessThan(0);
    expect(r.roiPct).toBeLessThan(0);
  });
});

describe("bad inputs are reported as unavailable", () => {
  it.each([
    ["missing price", { listPrice: null }],
    ["zero price", { listPrice: 0 }],
    ["negative price", { listPrice: -5 }],
    ["NaN price", { listPrice: Number.NaN }],
    ["infinite price", { listPrice: Number.POSITIVE_INFINITY }],
    ["missing ARV", { arvEstimate: null }],
    ["zero ARV", { arvEstimate: 0 }],
    ["missing repairs", { repairEstimate: null }],
    ["negative repairs", { repairEstimate: -1 }],
    ["city with no tax rate", { city: "Nowhere" }],
  ])("flip: %s", (_name, bad) => {
    const r = analyzeFlip(listing(bad), A, S);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems.length).toBeGreaterThan(0);
  });
  it.each([
    ["missing rent", { rentEstimateMonthly: null }],
    ["zero rent", { rentEstimateMonthly: 0 }],
    ["missing price", { listPrice: null }],
  ])("rental: %s", (_name, bad) => {
    expect(analyzeRental(listing(bad), A, S).ok).toBe(false);
  });
  it("missing rent does not block the flip analysis", () => {
    expect(analyzeFlip(listing({ rentEstimateMonthly: null }), A, S).ok).toBe(true);
  });
  it("a zero repair estimate is a valid input", () => {
    expect(flip(listing({ repairEstimate: 0 })).netProfit).toBeCloseTo(105_842.4375 + 27_000, 6);
  });
  it("never yields NaN or Infinity across the dataset at extreme assumptions", () => {
    const extreme: Assumptions = { ...A, sellingPct: 20, holdingMonths: 24, vacancyPct: 50, managementPct: 30 };
    for (const l of listings) {
      for (const r of [flip(l, extreme), rental(l, extreme)]) {
        for (const v of Object.values(r)) if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
      }
    }
  });
});
