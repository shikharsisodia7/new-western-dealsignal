"use client";

import { isBaseline, NO_SCENARIO, type Scenario } from "@/lib/finance/assumptions";
import { forStrategyChange } from "@/lib/filters";
import { describeScenario, PRESETS, TERMS } from "@/lib/labels";
import type { Settings } from "@/lib/settings";
import { useDeals } from "./deal-provider";
import { Segmented } from "./ui";

export function StrategySwitch({ dark }: { dark?: boolean }) {
  const { settings, updateSettings, filters, setFilters } = useDeals();
  return (
    <Segmented
      strong
      dark={dark}
      label="Investment strategy"
      value={settings.strategy}
      options={[
        { value: "flip", label: TERMS.flip.name },
        { value: "hold", label: TERMS.hold.name },
      ]}
      onChange={(strategy) => {
        if (strategy === settings.strategy) return;
        // Repairs matter to both strategies. ARV, rent and vacancy shocks do not carry over.
        updateSettings({ strategy, scenario: { ...NO_SCENARIO, repairPct: settings.scenario.repairPct } });
        setFilters(forStrategyChange(filters));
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
  const presets = PRESETS.filter((p) => p.strategies.includes(settings.strategy));
  return (
    <Segmented
      label="What-if scenario"
      value={presets.find((p) => same(p.scenario, settings.scenario))?.id ?? ""}
      options={presets.map((p) => ({ value: p.id, label: p.label }))}
      onChange={(id) => updateSettings({ scenario: presets.find((p) => p.id === id)?.scenario ?? NO_SCENARIO })}
    />
  );
}

/** The ranking measure and the scenario, side by side with their labels. */
export function ViewControls({ rank = true }: { rank?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
      {rank && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span aria-hidden>Rank by</span>
          <RankBySwitch />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span aria-hidden>What if</span>
        <ScenarioPresets />
      </div>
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
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-caution-line bg-caution-soft px-4 py-2.5 text-sm"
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
