"use client";

import { ArrowLeft, Columns3 } from "lucide-react";
import Link from "next/link";
import { money, number, percent, rateText } from "@/lib/format";
import { explainRank } from "@/lib/finance/explain";
import type { RankedListing } from "@/lib/finance/rank";
import { describeFacts, estimated, targetFor, TERMS } from "@/lib/labels";
import { checkListing } from "@/lib/quality";
import type { Settings } from "@/lib/settings";
import { Breakdown } from "./breakdown";
import { ScenarioNotice, StrategySwitch } from "./controls";
import { FullColumns } from "./column-chart";
import { useDeals } from "./deal-provider";
import { OfferRuler } from "./offer-ruler";
import { StressTest } from "./stress-test";
import { CheckList, SaveButton, toneOf } from "./ui";

function verdict(row: RankedListing, s: Settings): { text: string; style: string } {
  const goal = `${rateText(targetFor(s))} ${TERMS[s.strategy].targetUnit} target`;
  if (row.returnPct === null || row.dollars === null) return { text: "Cannot be judged yet", style: "text-amber" };
  if (row.dollars < 0)
    return {
      text: s.strategy === "flip" ? "Loses money at asking price" : "Costs more than it earns",
      style: "text-coral",
    };
  if (!row.meetsTarget) return { text: `Below your ${goal}`, style: "text-amber" };
  return { text: `Meets your ${goal}`, style: "text-mint" };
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

  const extra =
    settings.strategy === "flip" && row.flip.ok
      ? {
          label: "Break-even resale value",
          value: money(row.flip.breakEvenArv),
          note:
            row.flip.arvCushionPct >= 0
              ? `ARV can fall ${percent(row.flip.arvCushionPct, 0)}`
              : `ARV must rise ${percent(-row.flip.arvCushionPct, 0)}`,
        }
      : settings.strategy === "hold" && row.rental.ok
        ? {
            label: "Break-even rent",
            value: row.rental.breakEvenRent === null ? "None" : `${money(row.rental.breakEvenRent)}/mo`,
            note: `Estimated ${money(row.rental.monthlyRent)}/mo`,
          }
        : null;
  const tone = toneOf(row);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="-ml-1 inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to deals
        </Link>
        {shortlist.length >= 2 && (
          <Link href="/shortlist" className="button">
            <Columns3 aria-hidden className="size-4" />
            Compare saved
          </Link>
        )}
      </div>

      <section aria-label="Verdict" className="night p-5 shadow-float md:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="page-title md:text-4xl md:leading-11">{l.address}</h1>
            <p className="mt-1 text-night-muted">
              {l.city}, {l.state} {l.zip} · {describeFacts(l)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StrategySwitch dark />
            <SaveButton id={l.id} address={l.address} look="mint" />
          </div>
        </div>

        {row.returnPct !== null && row.dollars !== null && row.maxOffer !== null && l.listPrice !== null ? (
          <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-[auto_minmax(0,1fr)]">
            <dl className="flex flex-wrap items-end gap-x-8 gap-y-5 md:gap-x-10">
              <div>
                <dt className="text-sm text-night-muted">{estimated(terms.returnName)}</dt>
                <dd
                  className={`text-5xl leading-none font-semibold tracking-[-0.045em] md:text-[5.5rem] ${{ gain: "text-mint", loss: "text-coral", plain: "" }[tone]}`}
                >
                  {percent(row.returnPct)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-night-muted">{estimated(terms.dollarsName)}</dt>
                <dd
                  className={`text-2xl font-semibold tracking-[-0.03em] md:text-4xl ${tone === "loss" ? "text-coral" : ""}`}
                >
                  {money(row.dollars)}
                </dd>
              </div>
            </dl>
            <OfferRuler
              asking={l.listPrice}
              max={row.maxOffer}
              target={targetFor(settings)}
              meetsTarget={row.meetsTarget}
            />
            <div className="grid gap-x-12 gap-y-3 border-t border-night-line pt-5 lg:col-span-2 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <p className={`font-semibold ${style}`}>{text}</p>
                <p className="mt-1 max-w-prose text-night-muted">{explainRank(ranked, id, settings)}</p>
              </div>
              {extra && (
                <dl className="lg:text-right">
                  <dt className="text-sm text-night-muted">{extra.label}</dt>
                  <dd className="text-xl font-semibold tracking-tight">{extra.value}</dd>
                  <dd className="text-sm text-night-muted">{extra.note}</dd>
                </dl>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 border-t border-night-line pt-5">
            <p className={`font-semibold ${style}`}>{text}</p>
            <p className="mt-1 max-w-prose text-night-muted">{explainRank(ranked, id, settings)}</p>
          </div>
        )}
      </section>

      <ScenarioNotice />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Below xl the aside dissolves, so warnings come first, then the math, then the rest. */}
        <aside aria-label="Risks and listing facts" className="contents xl:order-2 xl:grid xl:gap-5">
          {dataChecks.length > 0 && (
            <section aria-labelledby="verify" className="rounded-xl border border-caution-line bg-caution-soft p-5">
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
              <div className="hidden px-5 pt-1 pb-6 md:block">
                <FullColumns row={row} strategy={settings.strategy} />
              </div>
              <Breakdown row={row} settings={settings} />
            </section>
          </div>
        )}
      </div>

      {row.returnPct !== null && <StressTest id={id} />}
    </div>
  );
}
