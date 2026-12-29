"use client";

import { useMemo } from "react";
import { isBaseline, NO_SCENARIO, type Scenario } from "@/lib/finance/assumptions";
import { rankListings } from "@/lib/finance/rank";
import { money, percent, shownDifference } from "@/lib/format";
import { TERMS } from "@/lib/labels";
import { REPAIR_STEPS, sensitivity, VALUE_STEPS } from "@/lib/sensitivity";
import { useDeals } from "./deal-provider";
import { toneOf } from "./ui";

const SLIDERS: Record<
  "flip" | "hold",
  { key: keyof Scenario; label: string; min: number; max: number; unit: string }[]
> = {
  flip: [
    { key: "repairPct", label: "Repair costs", min: -20, max: 100, unit: "%" },
    { key: "arvPct", label: "After-repair value", min: -40, max: 20, unit: "%" },
  ],
  hold: [
    { key: "repairPct", label: "Repair costs", min: -20, max: 100, unit: "%" },
    { key: "rentPct", label: "Rent", min: -40, max: 20, unit: "%" },
    { key: "vacancyPts", label: "Extra vacancy", min: 0, max: 40, unit: " points" },
  ],
};

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${Math.abs(n)}%`;

export function StressTest({ id }: { id: string }) {
  const { listings, ranked, settings, updateSettings } = useDeals();
  const { strategy, scenario } = settings;
  const terms = TERMS[strategy];
  const flip = strategy === "flip";
  const valueName = flip ? "ARV" : "Rent";
  const listing = listings.find((l) => l.id === id)!;

  const grid = useMemo(() => sensitivity(listing, settings), [listing, settings]);
  const baseline = useMemo(
    () => rankListings([listing], { ...settings, scenario: NO_SCENARIO })[0],
    [listing, settings],
  );
  const now = ranked.find((r) => r.listing.id === id);
  if (!now || now.returnPct === null || now.dollars === null || baseline.returnPct === null) return null;
  const change = shownDifference(now.returnPct, baseline.returnPct);
  const currentValue = flip ? scenario.arvPct : scenario.rentPct;

  return (
    <section aria-labelledby="stress" className="panel p-5">
      <h2 id="stress" className="section-title">
        What if the estimates are wrong?
      </h2>
      <p className="mt-0.5 text-sm text-muted">
        Pick a square or move a slider. Every listing is ranked again, not just this one.
      </p>

      <div className="mt-5 grid gap-x-12 gap-y-6 xl:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="grid content-start gap-x-12 gap-y-5 md:grid-cols-2 xl:grid-cols-1">
          <dl aria-label="Result with this scenario" className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            <div>
              <dt className="text-sm text-muted">{terms.returnName}</dt>
              <dd
                className={`text-4xl font-semibold tracking-[-0.035em] ${{ gain: "text-accent", loss: "text-loss", plain: "" }[toneOf(now)]}`}
              >
                {percent(now.returnPct)}
              </dd>
              <dd className="text-sm text-muted">
                {change === 0
                  ? "At baseline"
                  : `${change < 0 ? "\u2212" : "+"}${Math.abs(change).toFixed(1)} points from baseline`}
              </dd>
            </div>
            <div className="text-right">
              <dt className="text-sm text-muted">Rank</dt>
              <dd className="text-4xl font-semibold tracking-[-0.035em]">
                {now.rank === null ? "None" : `#${now.rank}`}
              </dd>
            </div>
            <div className="col-span-2 mt-2 flex justify-between border-t border-line pt-2 text-sm">
              <dt className="text-muted">{terms.dollarsName}</dt>
              <dd className={`font-semibold ${now.dollars < 0 ? "text-loss" : ""}`}>{money(now.dollars)}</dd>
            </div>
          </dl>

          <div className="space-y-2">
            {SLIDERS[strategy].map((s) => {
              const value = scenario[s.key];
              const text = `${value > 0 ? "+" : value < 0 ? "\u2212" : ""}${Math.abs(value)}${s.unit}`;
              return (
                <label key={s.key} className="block text-sm">
                  <span className="flex justify-between">
                    {s.label} <span className="font-semibold">{text}</span>
                  </span>
                  <input
                    type="range"
                    className="h-8 w-full accent-accent"
                    min={s.min}
                    max={s.max}
                    step={1}
                    value={value}
                    aria-valuetext={text}
                    onChange={(e) => updateSettings({ scenario: { ...scenario, [s.key]: Number(e.target.value) } })}
                  />
                </label>
              );
            })}
            <button
              type="button"
              className="link min-h-6 text-sm disabled:cursor-default disabled:text-muted disabled:no-underline"
              disabled={isBaseline(scenario)}
              onClick={() => updateSettings({ scenario: NO_SCENARIO })}
            >
              Reset to baseline
            </button>
          </div>
        </div>

        <div className="min-w-0">
          <table className="w-full table-fixed border-separate border-spacing-1 text-center text-sm">
            <caption className="mb-2 text-left text-sm text-muted">
              {terms.returnName} at each mix of higher repairs and {flip ? "lower resale value" : "lower rent"}
            </caption>
            <thead>
              <tr>
                <td className="w-16 md:w-24" />
                {VALUE_STEPS.map((v) => (
                  <th key={v} scope="col" className="pb-1 text-xs font-medium text-muted">
                    <span className="block">{valueName}</span>
                    {v === 0 ? "as listed" : signed(v)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((cells, i) => (
                <tr key={REPAIR_STEPS[i]}>
                  <th scope="row" className="pr-1 text-left text-xs font-medium text-muted">
                    <span className="block">Repairs</span>
                    {REPAIR_STEPS[i] === 0 ? "as listed" : signed(REPAIR_STEPS[i])}
                  </th>
                  {cells.map((c) => {
                    const pct = c.result.returnPct ?? 0;
                    const tone = toneOf(c.result);
                    const on = scenario.repairPct === c.repairPct && currentValue === c.valuePct;
                    return (
                      <td key={c.valuePct}>
                        <button
                          type="button"
                          aria-pressed={on}
                          aria-label={`Repairs ${signed(c.repairPct)}, ${valueName} ${signed(c.valuePct)}: ${percent(pct)}`}
                          onClick={() => updateSettings({ scenario: c.scenario })}
                          className={`h-11 w-full rounded-md font-semibold tracking-tight transition-[box-shadow,filter] hover:brightness-95 aria-pressed:shadow-[inset_0_0_0_2.5px_var(--color-ink)] ${{ gain: "bg-[#bfead5] text-accent-strong", plain: "bg-sunken", loss: "bg-[#f8d6d1] text-[#8f1d14]" }[tone]}`}
                        >
                          <span className="md:hidden">{percent(pct, 0)}</span>
                          <span className="hidden md:inline">{percent(pct)}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-[#bfead5]" /> Meets your target
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-[#d9d5ca]" /> Falls short
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-[#f8d6d1]" /> Loses money
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
