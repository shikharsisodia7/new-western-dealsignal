"use client";

import { rateText } from "@/lib/format";
import { targetFor, TERMS } from "@/lib/labels";
import { RankBySwitch, ScenarioNotice, ScenarioPresets, StrategySwitch } from "./controls";
import { useDeals } from "./deal-provider";
import { DealTable } from "./deal-table";
import { MoneyKey } from "./money-bar";
import { TopDeal } from "./top-deal";

export function DealsScreen() {
  const { ranked, settings, shortlist } = useDeals();
  const terms = TERMS[settings.strategy];
  const available = ranked.filter((r) => r.rank !== null);
  const top = available.slice(0, 3);
  const onTarget = available.filter((r) => r.meetsTarget).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Look at these three first</h1>
          <p className="mt-1 text-muted">
            The best of all {available.length} available listings. {onTarget} meet your {rateText(targetFor(settings))}{" "}
            {terms.targetUnit} target. {shortlist.length > 0 && `${shortlist.length} saved.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <StrategySwitch />
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted" aria-hidden>
              Rank by
            </span>
            <RankBySwitch />
          </div>
        </div>
      </div>

      <ScenarioPresets />
      <ScenarioNotice />

      <section aria-label="Top three" className="grid gap-4 lg:grid-cols-3">
        {top.map((row) => (
          <TopDeal key={row.listing.id} row={row} />
        ))}
      </section>

      <MoneyKey strategy={settings.strategy} />
      <DealTable />
    </div>
  );
}
