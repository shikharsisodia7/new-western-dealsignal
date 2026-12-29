"use client";

import { Bookmark, Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { RankedListing } from "@/lib/finance/rank";
import { money, percent } from "@/lib/format";
import { tradeOffs } from "@/lib/trade-offs";
import { TERMS } from "@/lib/labels";
import { CompareTable } from "./compare-table";
import { ScenarioNotice, StrategySwitch, ViewControls } from "./controls";
import { useDeals } from "./deal-provider";
import { SaveButton, toneOf } from "./ui";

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

  const trade = compared.length >= 2 ? tradeOffs(compared, settings.strategy) : [];

  const undecided = trade.filter((t) => !compared.some((r) => r.listing.address === t.winner));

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
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="page-title">Your shortlist</h1>
          <p className="mt-1 text-muted">
            Saved in this browser. Compare up to {MAX_COMPARED} at a time. All returns are estimates.
          </p>
        </div>
        <StrategySwitch />
      </div>
      <ViewControls rank={false} />
      <ScenarioNotice />

      <ul className={`grid gap-4 md:grid-cols-2 ${saved.length > 2 ? "xl:grid-cols-3" : ""}`}>
        {saved.map((row) => {
          const { listing: l } = row;
          const checked = comparedIds.includes(l.id);
          const tone = toneOf(row);
          const wins = trade.filter((t) => t.winner === l.address);
          return (
            <li
              key={l.id}
              className={`flex flex-col rounded-xl p-5 ${checked ? "night shadow-float" : "border border-line bg-surface"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold tracking-[-0.02em]">
                    <Link href={`/property/${l.id}`} className="underline-offset-4 hover:underline">
                      {l.address}
                    </Link>
                  </h2>
                  <p className={`text-sm ${checked ? "text-night-muted" : "text-muted"}`}>
                    {row.rank ? `Rank ${row.rank}` : row.unrankedReason} · {l.city}, {l.state}
                  </p>
                </div>
                <SaveButton look={checked ? "night" : "standard"} id={l.id} address={l.address} />
              </div>
              <dl className="mt-5 flex flex-wrap items-end gap-x-8 gap-y-2">
                <div>
                  <dt className={`text-sm ${checked ? "text-night-muted" : "text-muted"}`}>{terms.returnName}</dt>
                  <dd
                    className={`text-5xl leading-none font-semibold tracking-[-0.04em] ${{ gain: checked ? "text-mint" : "text-accent", loss: checked ? "text-coral" : "text-loss", plain: "" }[tone]}`}
                  >
                    {row.returnPct === null ? "Unavailable" : percent(row.returnPct)}
                  </dd>
                </div>
                <div>
                  <dt className={`text-sm ${checked ? "text-night-muted" : "text-muted"}`}>{terms.dollarsName}</dt>
                  <dd className="text-2xl font-semibold tracking-tight">
                    {row.dollars === null ? "Unavailable" : money(row.dollars)}
                  </dd>
                </div>
              </dl>
              {wins.length > 0 && (
                <ul aria-label="Best at" className="mt-5 space-y-2.5 text-sm font-medium text-mint">
                  {wins.map((w) => (
                    <li key={w.title} className="flex gap-2">
                      <Trophy aria-hidden className="mt-0.5 size-4 shrink-0" />
                      <span>
                        {w.title} <span className="block font-normal text-night-muted">{w.detail}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <label
                className={`mt-auto flex items-center gap-2.5 pt-5 text-sm ${checked ? "text-night-muted" : "text-muted"}`}
              >
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-bar-gain md:size-4"
                  aria-label={`Compare ${l.address}`}
                  checked={checked}
                  disabled={!checked && comparedIds.length >= MAX_COMPARED}
                  onChange={() => toggle(l.id)}
                />
                Compare
              </label>
            </li>
          );
        })}
      </ul>

      {compared.length >= 2 ? (
        <>
          {undecided.length > 0 && (
            <section aria-labelledby="trade-offs">
              <h2 id="trade-offs" className="section-title mb-3">
                No clear winner
              </h2>
              <dl className="panel grid divide-y divide-line md:auto-cols-fr md:grid-flow-col md:divide-x md:divide-y-0">
                {undecided.map((t) => (
                  <div key={t.title} className="p-5">
                    <dt className="text-sm text-muted">{t.title}</dt>
                    <dd className="mt-0.5 text-lg font-semibold tracking-tight">{t.winner}</dd>
                    <dd className="text-sm text-muted">{t.detail}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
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
