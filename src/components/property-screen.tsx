"use client";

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
import { MoneyBar } from "./money-bar";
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
  return { text: `Meets your ${goal}`, style: "bg-gain-soft text-gain" };
}

export function PropertyScreen({ id }: { id: string }) {
  const { ranked, settings, market } = useDeals();
  const row = ranked.find((r) => r.listing.id === id);
  if (!row) return null;

  const { listing: l } = row;
  const terms = TERMS[settings.strategy];
  const checks = checkListing(l, market);
  const dataChecks = checks.filter((c) => c.kind === "data");
  const risks = checks.filter((c) => c.kind === "deal");
  const { text, style } = verdict(row, settings);

  return (
    <div className="space-y-6">
      <Link href="/" className="link inline-block py-1 text-sm">
        Back to deals
      </Link>

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{l.address}</h1>
          <p className="mt-1 text-muted">
            {l.city}, {l.state} {l.zip} · {describeFacts(l)}
          </p>
          <p className="text-muted">
            {l.status} · {l.daysListed === null ? "days listed unknown" : `${number(l.daysListed)} days listed`} ·
            Source: {l.source}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <StrategySwitch />
          <SaveButton id={l.id} address={l.address} />
        </div>
      </div>

      <ScenarioNotice />

      <section aria-label="Verdict" className="panel p-5 md:p-6">
        <p className={`inline-block rounded px-2.5 py-1 text-sm font-semibold ${style}`}>{text}</p>
        <p className="mt-3 max-w-prose text-lg leading-relaxed">{explainRank(ranked, id, settings)}</p>
        {row.returnPct !== null && row.dollars !== null && row.maxOffer !== null && (
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4">
            <Metric label={terms.returnName} value={percent(row.returnPct)} tone={toneOf(row.returnPct)} />
            <Metric label={terms.dollarsName} value={money(row.dollars)} tone={toneOf(row.dollars)} />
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

      {dataChecks.length > 0 && (
        <section aria-labelledby="verify" className="rounded-md border border-[#e3c078] bg-caution-soft p-5 md:p-6">
          <h2 id="verify" className="mb-3 text-lg font-semibold">
            Verify before you act
          </h2>
          <CheckList checks={dataChecks} />
          <p className="mt-4 text-sm text-muted">
            These flags do not change the rank. The numbers above use the listing as given.
          </p>
        </section>
      )}

      {row.returnPct !== null && (
        <section aria-labelledby="money" className="panel p-5 md:p-6">
          <h2 id="money" className="mb-4 text-lg font-semibold">
            {settings.strategy === "flip" ? "Where the resale value goes" : "Where the rent goes"}
          </h2>
          <MoneyBar row={row} strategy={settings.strategy} legend />
          <Breakdown row={row} settings={settings} />
        </section>
      )}

      {row.returnPct !== null && <StressTest id={id} />}

      {risks.length > 0 && (
        <section aria-labelledby="risks" className="panel p-5 md:p-6">
          <h2 id="risks" className="mb-3 text-lg font-semibold">
            Other risks
          </h2>
          <CheckList checks={risks} />
        </section>
      )}
    </div>
  );
}
