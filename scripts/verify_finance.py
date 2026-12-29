"""Independent check of the return math.

Recomputes every result from data/properties.csv with exact fractions, using formulas
written from docs/financial-methodology.md rather than translated from the TypeScript.
Covers two sets of assumptions (the defaults, and one where every input differs), each at
baseline and under stress, ranked both by return and by dollars.

Usage: npm run verify:finance
"""
import csv, json, sys
from fractions import Fraction as F
from pathlib import Path

TAX = {"Atlanta": "0.89", "Dallas": "1.45", "Fort Worth": "1.54", "Houston": "1.50",
       "Indianapolis": "0.89", "Kansas City": "1.13", "Memphis": "0.97"}
INS = {"GA": "0.77", "IN": "0.96", "MO": "1.26", "TN": "1.07", "TX": "1.53"}
SETS = {
    "default": dict(buy=2, months=6, upkeep=400, sell=8, vacant=8, manage=10, maintain=1,
                    uplift=25, local=0, want_roi=20, want_yield=7),
    "altered": dict(buy=3, months=9, upkeep=650, sell="6.5", vacant=11, manage=7, maintain="1.75",
                    uplift=40, local="0.5", want_roi=15, want_yield=6),
}
SHOCKS = {"baseline": dict(repair=0, arv=0, rent=0, vacancy=0),
          "stress": dict(repair=20, arv=-10, rent=-10, vacancy=5)}
of = lambda pct: F(pct) / 100


def expected(p, a, shock):
    a = {k: F(v) for k, v in a.items()}
    price, base_arv = F(p["list_price"]), F(p["arv_estimate"])
    fix = F(p["repair_estimate"]) * (1 + of(shock["repair"]))
    arv = base_arv * (1 + of(shock["arv"]))
    rent = F(p["rent_estimate_monthly"]) * (1 + of(shock["rent"]))
    tax = of(F(TAX[p["city"]]) + a["local"])
    cover = of(F(INS[p["state"]]) + a["local"]) * (1 + of(a["uplift"]))

    carry = sum(price * (tax + cover) / 12 + a["upkeep"] for _ in range(int(a["months"])))
    invested = price + fix + price * of(a["buy"]) + carry
    proceeds = arv - arv * of(a["sell"])
    profit = proceeds - invested

    year = 12 * rent
    collected = year - year * of(a["vacant"] + shock["vacancy"])
    bills = base_arv * (tax + cover + of(a["maintain"]))
    noi = collected - collected * of(a["manage"]) - bills
    basis = price + price * of(a["buy"]) + fix

    # Offers: cost rises in a straight line with price, so find the line and solve it.
    fixed = fix + a["upkeep"] * a["months"]
    per_dollar = (invested - fixed) / price
    flip_offer = (proceeds / (1 + of(a["want_roi"])) - fixed) / per_dollar
    rent_offer = (noi / of(a["want_yield"]) - fix) / ((basis - fix) / price)
    return {
        "flip": {"grossSpread": arv - price - fix, "totalInvested": invested, "netProfit": profit,
                 "roiPct": 100 * profit / invested, "maxOffer": flip_offer,
                 "breakEvenArv": invested * arv / proceeds, "arvCushionPct": 100 * profit / proceeds},
        "rental": {"scheduledRent": year, "effectiveRent": collected, "noi": noi, "costBasis": basis,
                   "grossYieldPct": 100 * year / basis, "yieldOnCostPct": 100 * noi / basis,
                   "maxOffer": rent_offer, "breakEvenRent": rent * bills / (noi + bills)},
    }


rows = {r["id"]: r for r in csv.DictReader(open(Path(__file__).parent.parent / "data/properties.csv"))}
checked = bad = 0


def check(ok, *what):
    global checked, bad
    checked += 1
    if not ok:
        bad += 1
        print("MISMATCH", *what)


for run in json.load(sys.stdin):
    a, strategy = SETS[run["set"]], run["strategy"]
    name = " ".join(run[k] for k in ("set", "scenario", "strategy", "rankBy"))
    truth = {i: expected(r, a, SHOCKS[run["scenario"]]) for i, r in rows.items()}
    part, ratio, dollars, want = (("flip", "roiPct", "netProfit", a["want_roi"]) if strategy == "flip"
                                  else ("rental", "yieldOnCostPct", "noi", a["want_yield"]))
    for got in run["results"]:
        mine = truth[got["id"]]
        for side, fields in mine.items():
            for field, value in fields.items():
                check(abs(got[side][field] - float(value)) < 1e-6, name, got["id"], field, got[side][field], float(value))
        shown = round(float(mine[part][ratio]), 1)
        check(got["meetsTarget"] == (shown >= want), name, got["id"], "meetsTarget")
    key = ratio if run["rankBy"] == "return" else dollars
    order = sorted((i for i in rows if rows[i]["status"] != "Pending"), key=lambda i: -truth[i][part][key])
    check(order == [g["id"] for g in run["results"] if g["rank"]], name, "order")
    print(f"{name}: {', '.join(order[:3])}")
print(f"{checked} checks, {bad} mismatches")
sys.exit(1 if bad else 0)
