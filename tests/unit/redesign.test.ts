import { describe, expect, it } from "vitest";
import { activeFilters, applyFilters, countActive, NO_FILTERS, type Filters } from "@/lib/filters";
import { rankGap } from "@/lib/finance/explain";
import { rankListings } from "@/lib/finance/rank";
import { cashIn, spreadTrap, ticks } from "@/lib/market";
import { createLimiter } from "@/lib/rate-limit";
import { sensitivity } from "@/lib/sensitivity";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { tradeOffs } from "@/lib/trade-offs";
import { place, waterfall } from "@/lib/waterfall";
import { byId, listings } from "./fixtures";

const hold: Settings = { ...DEFAULT_SETTINGS, strategy: "hold" };
const flips = rankListings(listings, DEFAULT_SETTINGS);
const rentals = rankListings(listings, hold);
const pick = (rows: typeof flips, ...ids: string[]) => rows.filter((r) => ids.includes(r.listing.id));

describe("search", () => {
  const found = (search: string) =>
    applyFilters(flips, { ...NO_FILTERS, search }, "return").map((r) => r.listing.address);
  it("matches an address, a city and a street together, a ZIP and an ID", () => {
    expect(found("mesquite")).toEqual(["754 Mesquite Dr"]);
    expect(found("Dallas, walnut")).toEqual(["2765 Walnut Dr"]);
    expect(found("75236")).toContain("754 Mesquite Dr");
    expect(found("p023")).toEqual(["1238 Ash Dr"]);
  });
  it("ignores blank text and finds nothing for nonsense", () => {
    expect(found("  ")).toHaveLength(30);
    expect(countActive({ ...NO_FILTERS, search: "  " })).toBe(0);
    expect(found("zzz")).toEqual([]);
  });
});

describe("filter chips", () => {
  const f: Filters = { ...NO_FILTERS, search: "ash", place: "TX", maxPrice: "150k", minReturn: "20", targetOnly: true };
  it("names every active filter once and matches the count", () => {
    expect(activeFilters(f, "flip").map((c) => c.label)).toEqual([
      "\u201cash\u201d",
      "TX",
      "Up to $150,000",
      "ROI at least 20%",
      "Meets target",
    ]);
    expect(activeFilters(f, "flip")).toHaveLength(countActive(f));
    expect(activeFilters(f, "hold").map((c) => c.label)).toContain("Yield at least 20%");
  });
  it("shows no chip for half-typed text", () => {
    expect(activeFilters({ ...NO_FILTERS, maxPrice: "$" }, "flip")).toEqual([]);
  });
});

describe("short ranking reason", () => {
  it("compares first with second, and the rest with the deal above", () => {
    expect(rankGap(flips, flips[0], DEFAULT_SETTINGS)).toBe("3.7 points ahead of #2");
    expect(rankGap(flips, flips[1], DEFAULT_SETTINGS)).toBe("3.7 points behind #1");
  });
  it("has nothing to say about a pending sale", () => {
    expect(
      rankGap(
        flips,
        flips.find((r) => r.rank === null)!,
        DEFAULT_SETTINGS,
      ),
    ).toBeNull();
  });
});

describe("trade-offs", () => {
  it("names a winner for each question", () => {
    expect(tradeOffs(pick(flips, "P021", "P023", "P004"), "flip").map((t) => [t.winner, t.detail])).toEqual([
      ["1238 Ash Dr", "50.7% ROI"],
      ["754 Mesquite Dr", "$105,842 net profit"],
      ["1238 Ash Dr", "ARV can fall 33.6% before a loss"],
    ]);
  });
  it("never lets a loss win", () => {
    for (const t of tradeOffs(pick(flips, "P010", "P014"), "flip")) expect(t.winner).toBe("None of them");
  });
  it("calls a tie a tie", () => {
    const [row] = pick(rentals, "P021");
    expect(tradeOffs([row, row], "hold")[0].winner).toBe("A tie");
  });
});

describe("waterfall", () => {
  it.each(["flip", "hold"] as const)("%s: costs step down from income and end at the result", (strategy) => {
    for (const row of strategy === "flip" ? flips : rentals) {
      const steps = waterfall(row, strategy);
      const lastCost = steps.filter((s) => s.kind === "cost").at(-1)!;
      expect(lastCost.to).toBeCloseTo(steps.at(-1)!.to, 6);
      for (const s of steps) {
        const { left, width } = place(s, steps);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left + width).toBeLessThanOrEqual(100.000001);
      }
    }
  });
  it("draws a loss to the left of zero", () => {
    const steps = waterfall(pick(flips, "P010")[0], "flip");
    const loss = place(steps.at(-1)!, steps);
    expect(loss.left).toBe(0);
    expect(loss.width).toBeGreaterThan(0);
  });
});

describe("sensitivity grid", () => {
  const cell = (rows: ReturnType<typeof sensitivity>, repairs: number, value: number) =>
    rows.flat().find((c) => c.repairPct === repairs && c.valuePct === value)!;

  it("matches the ranking for the same scenario, in both strategies", () => {
    for (const [settings, key] of [
      [DEFAULT_SETTINGS, "arvPct"],
      [hold, "rentPct"],
    ] as const) {
      const found = cell(sensitivity(byId("P021"), settings), 20, -10);
      const scenario = { ...settings.scenario, repairPct: 20, [key]: -10 };
      const ranked = rankListings(listings, { ...settings, scenario }).find((r) => r.listing.id === "P021")!;
      expect(found.result.returnPct).toBe(ranked.returnPct);
      expect(found.scenario).toEqual(scenario);
    }
  });
  it("shows the baseline whatever scenario is on, and never improves as estimates worsen", () => {
    const shocked = { ...DEFAULT_SETTINGS, scenario: { ...DEFAULT_SETTINGS.scenario, repairPct: 50, arvPct: -20 } };
    const rows = sensitivity(byId("P021"), shocked);
    expect(cell(rows, 0, 0).result.returnPct).toBeCloseTo(46.97, 1);
    for (const r of rows)
      for (let i = 1; i < r.length; i++) expect(r[i].result.returnPct!).toBeLessThan(r[i - 1].result.returnPct!);
  });
});

describe("market map", () => {
  it("counts listings whose spread hides a loss", () => {
    expect(spreadTrap(flips)).toEqual({ looksGood: 28, losesMoney: 6 });
  });
  it("uses the cash each strategy needs", () => {
    expect(Math.round(cashIn(pick(flips, "P021")[0], "flip")!)).toBe(225358);
    expect(cashIn(pick(rentals, "P010")[0], "hold")).toBe(302120);
  });
  it("puts round ticks inside the range", () => {
    expect(ticks(-22, 55, 5)).toEqual([-20, 0, 20, 40]);
    expect(ticks(90_000, 540_000, 5)).toEqual([100_000, 200_000, 300_000, 400_000, 500_000]);
  });
});

it("the limiter counts each key alone and starts again in a new window", () => {
  let time = 0;
  const allow = createLimiter(2, 1000, () => time);
  expect([allow("a"), allow("a"), allow("a"), allow("b")]).toEqual([true, true, false, true]);
  time = 1000;
  expect(allow("a")).toBe(true);
});

it("a loss never meets a target of zero, even when it rounds to 0.0%", () => {
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    assumptions: { ...DEFAULT_SETTINGS.assumptions, targetFlipRoiPct: 0 },
    scenario: { ...DEFAULT_SETTINGS.scenario, repairPct: -20 },
  };
  for (const r of rankListings(listings, settings))
    if (r.dollars !== null && r.dollars < 0) expect(r.meetsTarget).toBe(false);
});
