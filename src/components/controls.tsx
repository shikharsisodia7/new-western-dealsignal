"use client";

import { isBaseline, NO_SCENARIO, type Scenario } from "@/lib/finance/assumptions";
import { forStrategyChange } from "@/lib/filters";
import { describeScenario, PRESETS, TERMS } from "@/lib/labels";
import type { Settings } from "@/lib/settings";
import { useDeals } from "./deal-provider";
import { Segmented } from "./ui";

export function StrategySwitch() {
  const { settings, updateSettings, filters, setFilters } = useDeals();
  return (
    <Segmented
      label="Investment strategy"
      value={settings.strategy}
      options={[
        { value: "flip", label: TERMS.flip.name },
        { value: "hold", label: TERMS.hold.name },
      ]}
      onChange={(strategy) => {
        // Repairs matter to both strategies. ARV, rent and vacancy shocks do not carry over.
        updateSettings({ strategy, scenario: { ...NO_SCENARIO, repairPct: settings.scenario.repairPct } });
        if (strategy !== settings.strategy) setFilters(forStrategyChange(filters));
      }}
    />
  );
}

export function RankBySwitch() {
  const { settings, updateSettings } = useDeals();
  const terms = TERMS[settings.strategy];
  return (
    <Segmented<Settings["rankBy"]>
      label="Rank by"
      value={settings.rankBy}
      options={[
        { value: "return", label: terms.returnName },
        { value: "dollars", label: terms.dollarsName },
      ]}
      onChange={(rankBy) => updateSettings({ rankBy })}
    />
  );
}

const same = (a: Scenario, b: Scenario) =>
  a.repairPct === b.repairPct && a.arvPct === b.arvPct && a.rentPct === b.rentPct && a.vacancyPts === b.vacancyPts;

export function ScenarioPresets() {
  const { settings, updateSettings } = useDeals();
  return (
    <div role="group" aria-label="What-if scenario" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-medium">What if</span>
      {PRESETS.filter((p) => p.strategies.includes(settings.strategy)).map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={same(p.scenario, settings.scenario)}
          onClick={() => updateSettings({ scenario: p.scenario })}
          className="h-10 rounded border border-[#8896a5] bg-surface px-3 text-sm hover:bg-navy-soft aria-pressed:border-navy aria-pressed:bg-navy-soft aria-pressed:font-medium md:h-8"
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

/** Shown on every screen that prints results, so a scenario is never mistaken for the baseline. */
export function ScenarioNotice() {
  const { settings, updateSettings } = useDeals();
  if (isBaseline(settings.scenario)) return null;
  return (
    <p
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded border border-[#e3c078] bg-caution-soft px-4 py-2.5 text-sm"
    >
      <span>
        <strong className="font-semibold">Scenario on:</strong> {describeScenario(settings.scenario)}. All results and
        ranks use it.
      </span>
      <button type="button" className="link min-h-6" onClick={() => updateSettings({ scenario: NO_SCENARIO })}>
        Back to baseline
      </button>
    </p>
  );
}
