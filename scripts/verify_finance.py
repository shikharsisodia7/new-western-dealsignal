"""Independent check of the return math.

Recomputes every result from data/properties.csv with exact fractions, using formulas
written from docs/financial-methodology.md rather than translated from the TypeScript.
Usage: npx tsx scripts/dump-analysis.ts | python3 scripts/verify_finance.py
"""
import csv, json, sys
from fractions import Fraction as F
from pathlib import Path

TAX = {"Atlanta": "0.89", "Dallas": "1.45", "Fort Worth": "1.54", "Houston": "1.50",
       "Indianapolis": "0.89", "Kansas City": "1.13", "Memphis": "0.97"}
INS = {"GA": "0.77", "IN": "0.96", "MO": "1.26", "TN": "1.07", "TX": "1.53"}
H = F(1, 100)

def expected(p, repair_up=0, arv_down=0, rent_down=0, vac_add=0):
    price, base_arv = F(p["list_price"]), F(p["arv_estimate"])
    fix = F(p["repair_estimate"]) * (100 + repair_up) * H
    arv = base_arv * (100 - arv_down) * H
    rent = F(p["rent_estimate_monthly"]) * (100 - rent_down) * H
    tax, ins = F(TAX[p["city"]]) * H, F(INS[p["state"]]) * H * F(5, 4)
    closing = price / 50
    carry = price * (tax + ins) / 2 + 6 * 400           # six months
    invested = price + fix + closing + carry
    profit = arv * F(92, 100) - invested
    year = 12 * rent
    collected = year * (92 - vac_add) * H
    noi = collected * F(9, 10) - base_arv * (tax + ins + H)
    basis = price * F(102, 100) + fix
    return {"flip": {"grossSpread": arv - price - fix, "totalInvested": invested, "netProfit": profit,
                     "roiPct": 100 * profit / invested},
            "rental": {"scheduledRent": year, "effectiveRent": collected, "noi": noi, "costBasis": basis,
                       "grossYieldPct": 100 * year / basis, "yieldOnCostPct": 100 * noi / basis}}

rows = {r["id"]: r for r in csv.DictReader(open(Path(__file__).parent.parent / "data/properties.csv"))}
app = json.load(sys.stdin)
checked = bad = 0
for name, results in app.items():
    shock = dict(repair_up=20, arv_down=10, rent_down=10, vac_add=5) if name.endswith("stress") else {}
    truth = {i: expected(r, **shock) for i, r in rows.items()}
    for got in results:
        for part, fields in truth[got["id"]].items():
            for field, want in fields.items():
                checked += 1
                if abs(got[part][field] - float(want)) > 1e-6:
                    bad += 1
                    print("MISMATCH", name, got["id"], field, got[part][field], float(want))
    part, field = ("flip", "roiPct") if name.startswith("flip") else ("rental", "yieldOnCostPct")
    order = sorted((i for i in rows if rows[i]["status"] != "Pending"), key=lambda i: -truth[i][part][field])
    app_order = [g["id"] for g in results if g["rank"]]
    checked += 1
    if order != app_order:
        bad += 1
        print("RANK MISMATCH", name)
    print(f"{name}: top 3 {order[:3]}")
print(f"{checked} values checked, {bad} mismatches")
sys.exit(1 if bad else 0)
