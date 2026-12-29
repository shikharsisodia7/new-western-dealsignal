"use client";

import { rateText } from "@/lib/format";
import { targetFor, TERMS } from "@/lib/labels";
import { ScenarioNotice, StrategySwitch, ViewControls } from "./controls";
import { useDeals } from "./deal-provider";
import { DealTable } from "./deal-table";
import { MarketMap } from "./market-map";
import { MoneyKey } from "./money-bar";
import { TopDeal } from "./top-deal";

export function DealsScreen() {
  const { ranked, settings } = useDeals();
  const available = ranked.filter((r) => r.rank !== null);
  const onTarget = available.filter((r) => r.meetsTarget).length;

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="page-title">Look at these three first</h1>
          <p className="mt-1 text-muted">
            Estimates for {available.length} available listings. {onTarget} meet your {rateText(targetFor(settings))}{" "}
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
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
        >
          {available.slice(0, 3).map((row, i) => (
            <TopDeal key={row.listing.id} row={row} lead={i === 0} />
          ))}
        </section>
        <div className="mt-3">
          <MoneyKey strategy={settings.strategy} />
        </div>
      </div>

      <MarketMap />
      <DealTable />
    </div>
  );
}
