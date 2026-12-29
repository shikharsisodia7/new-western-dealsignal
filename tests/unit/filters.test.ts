import { describe, expect, it } from "vitest";
import { applyFilters, countActive, NO_FILTERS, type Filters } from "@/lib/filters";
import { rankListings } from "@/lib/finance/rank";
import { splitMoney } from "@/lib/money-split";
import { money, percent, rateText, shownDifference } from "@/lib/format";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { listing, listings } from "./fixtures";

const ranked = rankListings(listings, DEFAULT_SETTINGS);
const run = (f: Partial<Filters>) => applyFilters(ranked, { ...NO_FILTERS, ...f }, "return");

describe("filters", () => {
  it("no filters keeps all 30 and puts unranked last", () => {
    const rows = run({});
    expect(rows).toHaveLength(30);
    expect(rows.slice(-5).every((r) => r.rank === null)).toBe(true);
  });
  it("filters by state and by city", () => {
    expect(run({ place: "TX" })).toHaveLength(14);
    expect(
      run({ place: "Dallas, TX" })
        .map((r) => r.listing.id)
        .sort(),
    ).toEqual(["P004", "P021", "P024"]);
  });
  it("accepts prices typed with symbols and combines filters", () => {
    const rows = run({ minPrice: "100000", maxPrice: "$150,000", minBeds: "4" });
    expect(rows.length).toBeGreaterThan(0);
    for (const { listing: l } of rows) {
      expect(l.listPrice).toBeGreaterThanOrEqual(100_000);
      expect(l.listPrice).toBeLessThanOrEqual(150_000);
      expect(l.beds).toBeGreaterThanOrEqual(4);
    }
  });
  it("ignores text that is not a number", () => expect(run({ maxPrice: "abc" })).toHaveLength(30));
  it("accepts a negative minimum profit", () => {
    expect(run({ minDollars: "-10000" }).length).toBeGreaterThan(run({ minDollars: "0" }).length);
  });
  it("sorts by profit and by price", () => {
    expect(run({ sort: "dollars" })[0].listing.id).toBe("P021");
    expect(run({ sort: "priceLow" })[0].listing.id).toBe("P022");
    expect(run({ sort: "priceHigh" })[0].listing.id).toBe("P019");
  });
  it("puts unknown prices last in both directions", () => {
    const rows = rankListings([listing({ id: "X", listPrice: null }), ...listings], DEFAULT_SETTINGS);
    for (const sort of ["priceLow", "priceHigh"] as const) {
      expect(applyFilters(rows, { ...NO_FILTERS, sort }, "return").at(-1)?.listing.id).toBe("X");
    }
  });
  it("counts active filters but not the sort", () => {
    expect(countActive({ ...NO_FILTERS, sort: "dollars", place: "TX", targetOnly: true })).toBe(2);
  });
});

describe("money split", () => {
  const row = (id: string) => ranked.find((r) => r.listing.id === id)!;
  const total = (s: { value: number }[]) => s.reduce((sum, x) => sum + x.value, 0);
  it("a profitable flip's slices add up to the resale value", () => {
    expect(total(splitMoney(row("P021"), "flip")!.drawn)).toBeCloseTo(360_000, 6);
  });
  it("a losing flip draws costs up to resale value, then the loss", () => {
    const s = splitMoney(row("P010"), "flip")!;
    expect(s.remainder.part).toBe("loss");
    expect(total(s.drawn)).toBeCloseTo(275_000 + s.remainder.value, 6);
  });
  it("rental slices add up to yearly rent", () => {
    for (const r of ranked)
      expect(total(splitMoney(r, "hold")!.drawn)).toBeCloseTo(r.listing.rentEstimateMonthly! * 12, 6);
  });
});

describe("formatting", () => {
  it("uses a true minus and never prints negative zero", () => {
    expect(money(-1234.5)).toBe("\u22121,235".replace("\u2212", "\u2212$"));
    expect(money(-0.2)).toBe("$0");
    expect(percent(-0.01)).toBe("0.0%");
    expect(percent(-2.26)).toBe("\u22122.3%");
  });
  it("shows a typed rate exactly", () =>
    expect([rateText(7.5), rateText(8.1 + 0.2), rateText(20)]).toEqual(["7.5%", "8.3%", "20%"]));
});

describe("shownDifference", () => {
  it("matches what a reader gets by subtracting the displayed numbers", () => {
    expect(shownDifference(43.549, 46.966)).toBe(-3.5);
  });
});
