"use client";

import { ArrowLeft, Columns3 } from "lucide-react";
import Link from "next/link";
import { money, number, percent, rateText } from "@/lib/format";
import { explainRank } from "@/lib/finance/explain";
import type { RankedListing } from "@/lib/finance/rank";
import { describeFacts, targetFor, TERMS } from "@/lib/labels";
import { checkListing } from "@/lib/quality";
import type { Settings } from "@/lib/settings";
import { Breakdown } from "./breakdown";
import { ScenarioNotice, StrategySwitch } from "./controls";
import { useDeals } from "./deal-provider";
import { StressTest } from "./stress-test";
import { CheckList, Metric, SaveButton, toneOf } from "./ui";

function verdict(row: RankedListing, s: Settings): { text: string; style: string } {
  const goal = `${rateText(targetFor(s))} ${TERMS[s.strategy].targetUnit} target`;
  if (row.returnPct === null || row.dollars === null)
    return { text: "Cannot be judged yet", style: "bg-caution-soft text-caution" };
  if (row.dollars < 0)
    return {
      text: s.strategy === "flip" ? "Loses money at asking price" : "Costs more than it earns",
      style: "bg-loss-soft text-loss",
    };
  if (!row.meetsTarget) return { text: `Below your ${goal}`, style: "bg-caution-soft text-caution" };
  return { text: `Meets your ${goal}`, style: "bg-accent-soft text-accent-strong" };
}

export function PropertyScreen({ id }: { id: string }) {
  const { ranked, settings, market, shortlist } = useDeals();
  const row = ranked.find((r) => r.listing.id === id);
  if (!row) return null;

  const { listing: l } = row;
  const terms = TERMS[settings.strategy];
  const checks = checkListing(l, market);
  const dataChecks = checks.filter((c) => c.kind === "data");
  const risks = checks.filter((c) => c.kind === "deal");
  const { text, style } = verdict(row, settings);

  const facts: [string, string][] = [
    ["Asking price", l.listPrice === null ? "Unknown" : money(l.listPrice)],
    ["ARV", l.arvEstimate === null ? "Unknown" : money(l.arvEstimate)],
    ["Repairs", l.repairEstimate === null ? "Unknown" : money(l.repairEstimate)],
    ["Rent", l.rentEstimateMonthly === null ? "Unknown" : `${money(l.rentEstimateMonthly)} a month`],
    ["Built", l.yearBuilt === null ? "Unknown" : String(l.yearBuilt)],
    ["Status", l.status],
    ["Listed", l.daysListed === null ? "Unknown" : `${number(l.daysListed)} days`],
    ["Source", l.source],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            href="/"
            className="-ml-1 inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm text-muted hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Back to deals
          </Link>
          <h1 className="page-title mt-1">{l.address}</h1>
          <p className="mt-0.5 text-sm text-muted">
            {l.city}, {l.state} {l.zip} · {describeFacts(l)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StrategySwitch />
          <SaveButton id={l.id} address={l.address} look="primary" />
          {shortlist.length >= 2 && (
            <Link href="/shortlist" className="button">
              <Columns3 aria-hidden className="size-4" />
              Compare saved
            </Link>
          )}
        </div>
      </div>

      <ScenarioNotice />

      <section aria-label="Verdict" className="panel shadow-raised">
        <div className="p-5">
          <p className={`inline-block rounded px-2 py-0.5 text-sm font-semibold ${style}`}>{text}</p>
          <p className="mt-2.5 max-w-prose leading-relaxed">{explainRank(ranked, id, settings)}</p>
        </div>
        {row.returnPct !== null && row.dollars !== null && row.maxOffer !== null && (
          <dl className="grid grid-cols-2 border-t border-line lg:grid-cols-4 [&>div]:border-line [&>div]:p-5 [&>div:nth-child(even)]:border-l [&>div:nth-child(n+3)]:border-t lg:[&>div:nth-child(n+3)]:border-t-0 lg:[&>div:nth-child(3)]:border-l">
            <Metric
              label={terms.returnName}
              value={percent(row.returnPct)}
              tone={toneOf(row)}
              note={`Target ${rateText(targetFor(settings))}`}
            />
            <Metric
              label={terms.dollarsName}
              value={money(row.dollars)}
              tone={row.dollars < 0 ? "loss" : "plain"}
              note={settings.strategy === "flip" ? "After every cost" : "Before any mortgage"}
            />
            <Metric
              label={`Most you can pay for ${rateText(targetFor(settings))}`}
              value={row.maxOffer > 0 ? money(row.maxOffer) : "No price works"}
              note={l.listPrice !== null && `Asking ${money(l.listPrice)}`}
            />
            {settings.strategy === "flip" && row.flip.ok && (
              <Metric
                label="Break-even resale value"
                value={money(row.flip.breakEvenArv)}
                note={
                  row.flip.arvCushionPct >= 0
                    ? `ARV can fall ${percent(row.flip.arvCushionPct, 0)}`
                    : `ARV must rise ${percent(-row.flip.arvCushionPct, 0)}`
                }
              />
            )}
            {settings.strategy === "hold" && row.rental.ok && (
              <Metric
                label="Break-even rent"
                value={row.rental.breakEvenRent === null ? "None" : `${money(row.rental.breakEvenRent)}/mo`}
                note={`Estimated ${money(row.rental.monthlyRent)}/mo`}
              />
            )}
          </dl>
        )}
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
        {/* Below xl the aside dissolves, so warnings come first, then the math, then the rest. */}
        <aside aria-label="Risks and listing facts" className="contents xl:order-2 xl:grid xl:gap-5">
          {dataChecks.length > 0 && (
            <section aria-labelledby="verify" className="rounded-lg border border-caution-line bg-caution-soft p-5">
              <h2 id="verify" className="section-title mb-3">
                Verify before you act
              </h2>
              <CheckList checks={dataChecks} />
              <p className="mt-4 text-sm text-muted">
                These flags do not change the rank. The numbers use the listing as given.
              </p>
            </section>
          )}
          {risks.length > 0 && (
            <section aria-labelledby="risks" className="panel order-2 p-5 xl:order-none">
              <h2 id="risks" className="section-title mb-3">
                Other risks
              </h2>
              <CheckList checks={risks} />
            </section>
          )}
          <section aria-labelledby="facts" className="panel order-3 p-5 xl:order-none">
            <h2 id="facts" className="section-title mb-2">
              Listing facts
            </h2>
            <dl className="text-sm">
              {facts.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4 border-b border-line py-1.5 last:border-0">
                  <dt className="text-muted">{name}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>

        {row.returnPct !== null && (
          <div className="order-1 min-w-0 space-y-5">
            <section aria-labelledby="money" className="panel overflow-hidden">
              <h2 id="money" className="section-title px-5 py-4">
                {settings.strategy === "flip" ? "Where the resale value goes" : "Where the rent goes"}
              </h2>
              <Breakdown row={row} settings={settings} />
            </section>
            <StressTest id={id} />
          </div>
        )}
      </div>
    </div>
  );
}
