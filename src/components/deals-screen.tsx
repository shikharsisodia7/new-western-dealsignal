"use client";

import { rateText } from "@/lib/format";
import { targetFor, TERMS } from "@/lib/labels";
import { ScenarioNotice, StrategySwitch, ViewControls } from "./controls";
import { useDeals } from "./deal-provider";
import { DealTable } from "./deal-table";
import { MoneyKey } from "./money-bar";
import { TopDeal } from "./top-deal";

export function DealsScreen() {
  const { ranked, settings } = useDeals();
  const available = ranked.filter((r) => r.rank !== null);
  const onTarget = available.filter((r) => r.meetsTarget).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="page-title">Look at these three first</h1>
          <p className="mt-0.5 text-sm text-muted">
            The best of {available.length} available listings. {onTarget} meet your {rateText(targetFor(settings))}{" "}
            {TERMS[settings.strategy].targetUnit} target.
          </p>
        </div>
        <StrategySwitch />
      </div>

      <ViewControls />
      <ScenarioNotice />

      <div>
        <section
          aria-label="Top three"
          className="panel grid divide-y divide-line shadow-raised md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {available.slice(0, 3).map((row) => (
            <TopDeal key={row.listing.id} row={row} />
          ))}
        </section>
        <div className="mt-3">
          <MoneyKey strategy={settings.strategy} />
        </div>
      </div>

      <DealTable />
    </div>
  );
}
