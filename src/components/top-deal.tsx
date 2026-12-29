"use client";

import { money, percent, rateText } from "@/lib/format";
import type { RankedListing } from "@/lib/finance/rank";
import { describeFacts, targetFor, TERMS } from "@/lib/labels";
import { checkListing } from "@/lib/quality";
import { useDeals } from "./deal-provider";
import { MoneyBar } from "./money-bar";
import { PropertyLink } from "./property-link";
import { SaveButton, toneOf, Metric, WarningIcon } from "./ui";

export function TopDeal({ row }: { row: RankedListing }) {
  const { settings, market } = useDeals();
  const { listing: l } = row;
  const terms = TERMS[settings.strategy];
  const warnings = checkListing(l, market).filter((c) => c.kind === "data");
  if (row.returnPct === null || row.dollars === null || row.maxOffer === null || l.listPrice === null) return null;

  return (
    <article aria-label={`Rank ${row.rank}: ${l.address}`} className="panel flex flex-col p-5">
      <div className="flex gap-3">
        <span className="text-3xl leading-none font-semibold text-navy">{row.rank}</span>
        <div className="min-w-0">
          <h2 className="leading-snug font-semibold">
            <PropertyLink id={l.id} className="hover:underline">
              {l.address}
            </PropertyLink>
          </h2>
          <p className="text-sm text-muted">
            {l.city}, {l.state}
          </p>
          <p className="text-sm text-muted">{describeFacts(l)}</p>
        </div>
      </div>

      <dl className="my-4 grid grid-cols-2 gap-4">
        <Metric label={terms.returnName} value={percent(row.returnPct)} tone={toneOf(row.returnPct)} />
        <Metric label={terms.dollarsName} value={money(row.dollars)} tone={toneOf(row.dollars)} />
      </dl>
      <MoneyBar row={row} strategy={settings.strategy} />
      <p className="mt-3 text-sm">
        Asking {money(l.listPrice)}.{" "}
        {row.maxOffer > 0 ? (
          <>
            Pay up to <strong className="font-semibold">{money(row.maxOffer)}</strong> to earn{" "}
            {rateText(targetFor(settings))}.
          </>
        ) : (
          <>No price earns {rateText(targetFor(settings))}.</>
        )}
      </p>

      {warnings.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-caution">
          {warnings.map((w) => (
            <li key={w.id} className="flex gap-2">
              <WarningIcon />
              {w.title}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex gap-2 pt-5">
        <PropertyLink id={l.id} className="button button-primary flex-1">
          See the math
        </PropertyLink>
        <SaveButton id={l.id} address={l.address} />
      </div>
    </article>
  );
}
