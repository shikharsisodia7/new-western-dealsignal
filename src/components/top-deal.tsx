"use client";

import { ArrowRight } from "lucide-react";
import { rankGap } from "@/lib/finance/explain";
import type { RankedListing } from "@/lib/finance/rank";
import { money, percent, rateText } from "@/lib/format";
import { describeFacts, targetFor, TERMS } from "@/lib/labels";
import { checkListing } from "@/lib/quality";
import { useDeals } from "./deal-provider";
import { MoneyBar } from "./money-bar";
import { PropertyLink } from "./property-link";
import { Metric, SaveButton, toneOf, WarningIcon } from "./ui";

export function TopDeal({ row }: { row: RankedListing }) {
  const { ranked, settings, market } = useDeals();
  const { listing: l } = row;
  const terms = TERMS[settings.strategy];
  const warnings = checkListing(l, market).filter((c) => c.kind === "data");
  const gap = rankGap(ranked, row, settings);
  if (row.returnPct === null || row.dollars === null || row.maxOffer === null || l.listPrice === null) return null;

  return (
    <article aria-label={`Rank ${row.rank}: ${l.address}`} className="flex min-w-0 flex-col p-5 md:p-4 lg:p-5">
      <p className="flex items-baseline justify-between gap-3 text-sm text-muted">
        <span className="font-semibold text-ink">#{row.rank}</span>
        {gap}
      </p>
      <h2 className="mt-1.5 text-lg leading-snug font-semibold tracking-tight">
        <PropertyLink id={l.id} className="underline-offset-3 hover:underline">
          {l.address}
        </PropertyLink>
      </h2>
      <p className="text-sm text-muted">
        {l.city}, {l.state}
      </p>
      <p className="text-sm text-muted">{describeFacts(l)}</p>

      <dl className="mt-4 mb-3 grid grid-cols-2 gap-4 md:max-lg:grid-cols-1 md:max-lg:gap-2">
        <Metric label={terms.returnName} value={percent(row.returnPct)} tone={toneOf(row)} />
        <Metric label={terms.dollarsName} value={money(row.dollars)} tone={toneOf(row) === "loss" ? "loss" : "plain"} />
      </dl>
      <MoneyBar row={row} strategy={settings.strategy} />

      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Asking price</dt>
          <dd className="font-medium">{money(l.listPrice)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Most to pay for {rateText(targetFor(settings))}</dt>
          <dd className="font-medium">{row.maxOffer > 0 ? money(row.maxOffer) : "No price works"}</dd>
        </div>
      </dl>

      {warnings.length > 0 && (
        <div className="mt-4 border-t border-line pt-3 text-sm">
          <p className="font-medium">Verify first</p>
          <ul className="mt-1.5 space-y-1 text-caution">
            {warnings.map((w) => (
              <li key={w.id} className="flex gap-2">
                <WarningIcon />
                {w.title}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <PropertyLink id={l.id} className="button button-primary group flex-1">
          <span className="flex items-center gap-2">
            See the math
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </PropertyLink>
        <SaveButton id={l.id} address={l.address} />
      </div>
    </article>
  );
}
