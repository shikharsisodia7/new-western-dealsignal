"use client";

import { useMemo } from "react";
import { isBaseline, NO_SCENARIO, type Scenario } from "@/lib/finance/assumptions";
import { rankListings } from "@/lib/finance/rank";
import { money, percent, shownDifference } from "@/lib/format";
import { describeScenario, PRESETS, TERMS } from "@/lib/labels";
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

export function StressTest({ id }: { id: string }) {
  const { listings, settings, updateSettings } = useDeals();
  const { strategy, scenario } = settings;
  const terms = TERMS[strategy];

  const rows = useMemo(() => {
    const presets = PRESETS.filter((p) => p.strategies.includes(strategy)).map((p) => ({
      label: p.label,
      scenario: p.scenario,
    }));
    const isPreset = presets.some((p) => describeScenario(p.scenario) === describeScenario(scenario));
    const all = isPreset ? presets : [...presets, { label: "Your scenario", scenario }];
    return all.map((p) => {
      const result = rankListings(listings, { ...settings, scenario: p.scenario }).find((r) => r.listing.id === id);
      return { ...p, result, current: describeScenario(p.scenario) === describeScenario(scenario) };
    });
  }, [listings, settings, strategy, scenario, id]);

  const baseline = rows[0].result;
  const now = rows.find((r) => r.current)?.result;
  const readout =
    now && now.returnPct !== null && now.dollars !== null
      ? [
          { label: terms.returnName, value: percent(now.returnPct), tone: toneOf(now) },
          { label: terms.dollarsName, value: money(now.dollars), tone: now.dollars < 0 ? "loss" : "plain" } as const,
          { label: "Rank", value: now.rank === null ? "None" : `#${now.rank}`, tone: "plain" } as const,
        ]
      : [];

  return (
    <section aria-labelledby="stress" className="panel overflow-hidden">
      <div className="p-5">
        <h2 id="stress" className="section-title">
          What if the estimates are wrong?
        </h2>
        <p className="mt-0.5 text-sm text-muted">Moving a slider re-ranks every listing, not just this one.</p>

        <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-2">
          <div className="space-y-3">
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
                    className="mt-1 h-8 w-full accent-accent"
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
            {!isBaseline(scenario) && (
              <button
                type="button"
                className="link min-h-6 text-sm"
                onClick={() => updateSettings({ scenario: NO_SCENARIO })}
              >
                Reset sliders
              </button>
            )}
          </div>
          <dl
            aria-label="Result with these sliders"
            className="flex flex-wrap content-center items-center justify-between gap-x-5 gap-y-3 self-start rounded-md bg-paper px-5 py-4"
          >
            {readout.map((r) => (
              <div key={r.label}>
                <dt className="text-sm text-muted">{r.label}</dt>
                <dd
                  className={`mt-0.5 text-xl font-semibold tracking-tight ${{ gain: "text-accent", loss: "text-loss", plain: "" }[r.tone]}`}
                >
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <table className="w-full border-t border-line text-sm">
        <thead className="text-muted">
          <tr className="border-b border-line [&>th]:py-2 [&>th]:pr-5 [&>th]:font-medium">
            <th scope="col" className="pl-5 text-left">
              Scenario
            </th>
            <th scope="col" className="text-right">
              {terms.returnName}
            </th>
            <th scope="col" className="hidden text-right sm:table-cell">
              Change
            </th>
            <th scope="col" className="text-right">
              {terms.dollarsName}
            </th>
            <th scope="col" className="text-right">
              Rank
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, result, current }) => {
            if (
              !result ||
              result.returnPct === null ||
              result.dollars === null ||
              !baseline ||
              baseline.returnPct === null
            )
              return null;
            const change = shownDifference(result.returnPct, baseline.returnPct);
            const color = result.dollars < 0 ? "text-loss" : "";
            return (
              <tr
                key={label}
                aria-current={current || undefined}
                className="border-b border-line last:border-0 aria-[current=true]:bg-accent-soft [&>td]:py-2 [&>td]:pr-5 [&>td]:text-right"
              >
                <th scope="row" className="py-2 pr-2 pl-5 text-left font-normal">
                  {label}
                  {current && <span className="text-muted"> (showing)</span>}
                </th>
                <td className={`font-semibold ${color}`}>{percent(result.returnPct)}</td>
                <td className="hidden text-muted sm:table-cell">
                  {label === "Baseline" ? "" : `${change < 0 ? "\u2212" : "+"}${Math.abs(change).toFixed(1)} points`}
                </td>
                <td className={`font-semibold ${color}`}>{money(result.dollars)}</td>
                <td>{result.rank === null ? "None" : `#${result.rank}`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
