import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, settingsSchema, parseSettings, type Settings } from "@/lib/settings";
import { rankListings } from "@/lib/finance/rank";
import { explainRank } from "@/lib/finance/explain";
import { checkListing, marketContext } from "@/lib/quality";
import { byId, listing, listings } from "./fixtures";

const flipByRoi = DEFAULT_SETTINGS;
const holdByYield: Settings = { ...DEFAULT_SETTINGS, strategy: "hold" };
const top = (s: Settings, n = 3, ls = listings) =>
  rankListings(ls, s)
    .filter((r) => r.rank !== null)
    .slice(0, n)
    .map((r) => r.listing.id);

describe("ranking", () => {
  it("ranks flips by ROI and rentals by yield on cost, with different winners", () => {
    expect(top(flipByRoi)).toEqual(["P023", "P021", "P004"]);
    expect(top(holdByYield)[0]).toBe("P021");
    expect(top(holdByYield)).not.toEqual(top(flipByRoi));
  });
  it("ranking by dollars puts the bigger profit first", () => {
    expect(top({ ...flipByRoi, rankBy: "dollars" })[0]).toBe("P021");
  });
  it("never ranks a Pending listing, but still returns it", () => {
    const ranked = rankListings(listings, holdByYield);
    expect(ranked).toHaveLength(30);
    const pending = ranked.filter((r) => r.listing.status === "Pending");
    expect(pending).toHaveLength(5);
    for (const r of pending) expect(r).toMatchObject({ rank: null, unrankedReason: "Pending sale" });
  });
  it("ranks are 1..25 with no gaps", () => {
    const ranks = rankListings(listings, flipByRoi).flatMap((r) => r.rank ?? []);
    expect(ranks).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
  });
  it("puts a listing with missing inputs last and says why", () => {
    const ranked = rankListings([listing({ id: "X", arvEstimate: null }), byId("P010")], flipByRoi);
    expect(ranked.map((r) => r.listing.id)).toEqual(["P010", "X"]);
    expect(ranked[1]).toMatchObject({ rank: null, returnPct: null, dollars: null });
    expect(ranked[1].unrankedReason).toMatch(/after-repair value/i);
  });
  it("breaks equal ROI by dollars, then by ID", () => {
    const base = listing({ id: "B" });
    const twin = { ...base, id: "A" };
    // Same ratio at double the size: needs no fixed monthly cost to tie exactly.
    const double = listing({ id: "Z", listPrice: 378_000, arvEstimate: 720_000, repairEstimate: 54_000 });
    const s = { ...flipByRoi, assumptions: { ...flipByRoi.assumptions, carryMonthly: 0 } };
    expect(top(s, 3, [base, twin, double])).toEqual(["Z", "A", "B"]);
  });
  it("re-ranks when an assumption changes", () => {
    const a = flipByRoi.assumptions;
    const cheapAtlanta = { ...a, sellingPct: 8, carryMonthly: 5000 };
    expect(top({ ...flipByRoi, assumptions: cheapAtlanta })).not.toEqual(top(flipByRoi));
  });
  it("re-ranks when a scenario changes", () => {
    const order = (s: Settings) => top(s, 25);
    expect(order({ ...flipByRoi, scenario: { ...flipByRoi.scenario, repairPct: 50 } })).not.toEqual(order(flipByRoi));
    expect(order({ ...holdByYield, scenario: { ...flipByRoi.scenario, vacancyPts: 20 } })).not.toEqual(
      order(holdByYield),
    );
  });
});

describe("explanations quote the real numbers", () => {
  it("first place compares with second", () => {
    const text = explainRank(rankListings(listings, flipByRoi), "P023", flipByRoi);
    expect(text).toMatch(/#1 of 25/);
    expect(text).toMatch(/#2/);
  });
  it("covers pending and unavailable listings", () => {
    expect(explainRank(rankListings(listings, flipByRoi), "P022", flipByRoi)).toMatch(/pending/i);
    const broken = [listing({ id: "X", listPrice: null })];
    expect(explainRank(rankListings(broken, flipByRoi), "X", flipByRoi)).toMatch(/no usable list price/i);
  });
});

describe("data checks", () => {
  const market = marketContext(listings);
  const ids = (id: string) => checkListing(byId(id), market).map((c) => c.id);
  it("flags 'New' after 87 days", () => expect(ids("P023")).toContain("status-age"));
  it("flags a 4-bed, 3-bath home in 872 sqft with an extreme ARV per sqft", () => {
    expect(ids("P029")).toEqual(expect.arrayContaining(["sqft-per-bed", "arv-per-sqft"]));
  });
  it("flags 5 beds on 1 bath", () => expect(ids("P007")).toContain("beds-baths"));
  it("flags rent at 2% of price", () => expect(ids("P021")).toContain("rent-ratio"));
  it("does not flag an ordinary listing", () => {
    expect(checkListing(byId("P026"), market).filter((c) => c.kind === "data")).toEqual([]);
  });
  it("flags suspicious listings without removing them from the ranking", () => {
    expect(rankListings(listings, flipByRoi).find((r) => r.listing.id === "P029")?.rank).not.toBeNull();
  });
  it("reports missing facts and survives an empty market", () => {
    const empty = listing({ sqft: null, beds: null, baths: null, yearBuilt: null, daysListed: null });
    expect(checkListing(empty, marketContext([])).map((c) => c.id)).toContain("missing");
  });
});

describe("settings", () => {
  it("defaults are valid", () => expect(settingsSchema.parse(DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS));
  it.each([null, {}, "x", { ...DEFAULT_SETTINGS, strategy: "wish" }])("falls back to defaults for %j", (bad) => {
    expect(parseSettings(bad)).toEqual(DEFAULT_SETTINGS);
  });
  it.each([
    ["negative vacancy", { vacancyPct: -1 }],
    ["selling cost of 100%", { sellingPct: 100 }],
    ["zero target yield", { targetYieldPct: 0 }],
    ["NaN", { buyingPct: Number.NaN }],
    ["text", { holdingMonths: "6" }],
    ["unknown key", { hack: 1 }],
  ])("rejects %s", (_n, bad) => {
    const next = { ...DEFAULT_SETTINGS, assumptions: { ...DEFAULT_SETTINGS.assumptions, ...bad } };
    expect(settingsSchema.safeParse(next).success).toBe(false);
  });
});
