"use client";

import { ArrowRight } from "lucide-react";
import { rankGap } from "@/lib/finance/explain";
import type { RankedListing } from "@/lib/finance/rank";
import { money, percent, rateText } from "@/lib/format";
import { describeFacts, estimated, targetFor, TERMS } from "@/lib/labels";
import { checkListing } from "@/lib/quality";
import { SummaryColumns } from "./column-chart";
import { useDeals } from "./deal-provider";
import { MoneyBar } from "./money-bar";
import { PropertyLink } from "./property-link";
import { SaveButton, toneOf, WarningIcon } from "./ui";

/** One of the best three. The leader gets a large navy panel with its own chart. */
export function TopDeal({ row, lead }: { row: RankedListing; lead: boolean }) {
  const { ranked, settings, market } = useDeals();
  const { listing: l } = row;
  const terms = TERMS[settings.strategy];
  const warnings = checkListing(l, market).filter((c) => c.kind === "data");
  if (row.returnPct === null || row.dollars === null || row.maxOffer === null || l.listPrice === null) return null;

  const tone = toneOf(row);
  const muted = lead ? "text-night-muted" : "text-muted";
  const color = lead
    ? { gain: "text-mint", loss: "text-coral", plain: "" }[tone]
    : { gain: "text-accent", loss: "text-loss", plain: "" }[tone];

  return (
    <article
      aria-label={`Rank ${row.rank}: ${l.address}`}
      className={`flex min-w-0 flex-col ${lead ? "night p-5 shadow-float md:col-span-2 md:p-6 xl:col-span-1 xl:row-span-2" : "panel p-5 xl:py-4"}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2
            className={`font-semibold tracking-[-0.02em] ${lead ? "text-2xl md:text-[1.75rem] md:leading-9" : "text-lg leading-6"}`}
          >
            <PropertyLink id={l.id} className="underline-offset-4 hover:underline">
              {l.address}
            </PropertyLink>
          </h2>
          <p className={`text-sm ${muted}`}>
            {l.city}, {l.state} · {describeFacts(l)}
          </p>
          <p className={`text-sm font-medium ${lead ? "text-mint" : ""}`}>{rankGap(ranked, row, settings)}</p>
        </div>
        <span
          className={`grid shrink-0 place-items-center rounded-full font-semibold ${lead ? "size-11 bg-mint text-lg text-night" : "size-8 bg-night text-sm text-white"}`}
        >
          <span className="sr-only">Rank </span>
          {row.rank}
        </span>
      </div>

      <dl className={`flex flex-wrap items-end gap-x-8 gap-y-3 ${lead ? "mt-4 md:mt-5" : "mt-3"}`}>
        <div>
          <dt className={`text-sm ${muted}`}>{estimated(terms.returnName)}</dt>
          <dd
            className={`font-semibold tracking-[-0.04em] ${color} ${lead ? "text-5xl leading-none md:text-7xl" : "text-3xl"}`}
          >
            {percent(row.returnPct)}
          </dd>
        </div>
        <div>
          <dt className={`text-sm ${muted}`}>{estimated(terms.dollarsName)}</dt>
          <dd
            className={`font-semibold tracking-[-0.03em] ${lead ? "text-2xl md:text-3xl" : "text-3xl"} ${tone === "loss" ? color : ""}`}
          >
            {money(row.dollars)}
          </dd>
        </div>
      </dl>

      {!lead && (
        <div className="mt-3">
          <MoneyBar row={row} strategy={settings.strategy} />
        </div>
      )}

      {/* Warnings sit directly under the numbers they put in doubt. */}
      {warnings.length > 0 && (
        <ul
          aria-label="Verify first"
          className={`mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm ${lead ? "text-amber" : "text-caution"}`}
        >
          {warnings.map((w) => (
            <li key={w.id} className="flex gap-2">
              <WarningIcon />
              {w.title}
            </li>
          ))}
        </ul>
      )}

      <dl className={`flex flex-wrap gap-x-6 gap-y-1 text-sm mt-3`}>
        <div className="flex gap-2">
          <dt className={muted}>Asking</dt>
          <dd className="font-medium">{money(l.listPrice)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className={muted}>Most to pay for {rateText(targetFor(settings))}</dt>
          <dd className="font-medium">{row.maxOffer > 0 ? money(row.maxOffer) : "No price works"}</dd>
        </div>
      </dl>

      <div className={`flex flex-wrap gap-2 pt-4 ${lead ? "" : "mt-auto"}`}>
        <PropertyLink id={l.id} className={`button group flex-1 ${lead ? "button-mint" : "button-primary"}`}>
          <span className="flex items-center gap-2">
            See the math
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </PropertyLink>
        <SaveButton id={l.id} address={l.address} look={lead ? "night" : "standard"} />
      </div>

      {/* Phones skip the chart to keep the card short. The property page has every step. */}
      {lead && (
        <div className="mt-auto hidden pt-6 md:block">
          <SummaryColumns row={row} strategy={settings.strategy} />
        </div>
      )}
    </article>
  );
}
