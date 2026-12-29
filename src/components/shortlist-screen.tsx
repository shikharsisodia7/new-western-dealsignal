"use client";

import { Bookmark } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { RankedListing } from "@/lib/finance/rank";
import { money } from "@/lib/format";
import { tradeOffs } from "@/lib/trade-offs";
import { TERMS } from "@/lib/labels";
import { CompareTable } from "./compare-table";
import { ScenarioNotice, StrategySwitch, ViewControls } from "./controls";
import { useDeals } from "./deal-provider";
import { ReturnPill, SaveButton } from "./ui";

const MAX_COMPARED = 3;

export function ShortlistScreen() {
  const { ranked, shortlist, settings } = useDeals();
  // Null until the visitor chooses, so new saves fill the comparison by default.
  const [chosen, setChosen] = useState<string[] | null>(null);
  const terms = TERMS[settings.strategy];

  // Ranked order, so the best saved deal always reads first.
  const saved = ranked.filter((r) => shortlist.includes(r.listing.id));
  const comparedIds = (chosen ?? saved.map((r) => r.listing.id))
    .filter((id) => shortlist.includes(id))
    .slice(0, MAX_COMPARED);
  const compared: RankedListing[] = saved.filter((r) => comparedIds.includes(r.listing.id));

  const toggle = (id: string) =>
    setChosen(comparedIds.includes(id) ? comparedIds.filter((x) => x !== id) : [...comparedIds, id]);

  if (saved.length === 0) {
    return (
      <div className="panel mx-auto mt-6 max-w-lg px-6 py-14 text-center">
        <Bookmark aria-hidden className="mx-auto size-6 text-accent" />
        <h1 className="page-title mt-4">Your shortlist is empty</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
          Save a listing and it stays here in this browser, even after a refresh. Save two or three to compare them.
        </p>
        <Link href="/" className="button button-primary mt-6">
          See ranked deals
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="page-title">Your shortlist</h1>
          <p className="mt-0.5 text-sm text-muted">Saved in this browser. Compare up to {MAX_COMPARED} at a time.</p>
        </div>
        <StrategySwitch />
      </div>
      <ViewControls rank={false} />
      <ScenarioNotice />

      <ul className="panel divide-y divide-line">
        {saved.map((row) => {
          const { listing: l } = row;
          const checked = comparedIds.includes(l.id);
          return (
            <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-2.5 text-sm">
              <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-1">
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-accent md:size-4"
                    aria-label={`Compare ${l.address}`}
                    checked={checked}
                    disabled={!checked && comparedIds.length >= MAX_COMPARED}
                    onChange={() => toggle(l.id)}
                  />
                  <span>
                    <Link href={`/property/${l.id}`} className="font-medium underline-offset-3 hover:underline">
                      {l.address}
                    </Link>
                    <span className="block text-muted">
                      {row.rank ? `Rank ${row.rank}` : row.unrankedReason} · {l.city}, {l.state}
                    </span>
                  </span>
                </div>
                <dl className="flex gap-6 pl-8 md:pl-0">
                  <div className="md:flex md:w-40 md:items-center md:justify-end md:gap-2">
                    <dt className="text-muted">{terms.returnName}</dt>
                    <dd className="-ml-2 md:mr-2 md:ml-0">
                      <ReturnPill row={row} />
                    </dd>
                  </div>
                  <div className="md:flex md:w-40 md:items-center md:justify-end md:gap-2">
                    <dt className="text-muted">{terms.dollarsName}</dt>
                    <dd className={`font-semibold ${row.dollars !== null && row.dollars < 0 ? "text-loss" : ""}`}>
                      {row.dollars === null ? "Unavailable" : money(row.dollars)}
                    </dd>
                  </div>
                </dl>
              </div>
              <SaveButton look="icon" id={l.id} address={l.address} />
            </li>
          );
        })}
      </ul>

      {compared.length >= 2 ? (
        <>
          <section aria-labelledby="trade-offs">
            <h2 id="trade-offs" className="section-title mb-3">
              What each one is best at
            </h2>
            <dl className="panel grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
              {tradeOffs(compared, settings.strategy).map((t) => (
                <div key={t.title} className="p-4">
                  <dt className="text-sm text-muted">{t.title}</dt>
                  <dd className="mt-0.5 font-semibold">{t.winner}</dd>
                  <dd className="text-sm text-muted">{t.detail}</dd>
                </div>
              ))}
            </dl>
          </section>
          <CompareTable rows={compared} strategy={settings.strategy} />
        </>
      ) : (
        <p className="panel px-5 py-8 text-center text-sm text-muted">
          {saved.length === 1
            ? "Save one more listing to compare them side by side."
            : "Tick at least two listings to compare them."}
        </p>
      )}
    </div>
  );
}
