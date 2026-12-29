"use client";

import Link from "next/link";
import { useState } from "react";
import type { RankedListing } from "@/lib/finance/rank";
import { money, percent } from "@/lib/format";
import { TERMS } from "@/lib/labels";
import { CompareTable } from "./compare-table";
import { ScenarioNotice, ScenarioPresets, StrategySwitch } from "./controls";
import { useDeals } from "./deal-provider";
import { SaveButton } from "./ui";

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
      <div className="mx-auto max-w-lg py-16">
        <h1 className="text-2xl font-semibold tracking-tight">Your shortlist is empty</h1>
        <p className="mt-2 text-muted">
          Save a listing and it stays here in this browser, even after a refresh. Save two or three to compare them.
        </p>
        <Link href="/" className="button button-primary mt-6">
          See ranked deals
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Your shortlist</h1>
          <p className="mt-1 text-muted">Saved in this browser. Compare up to {MAX_COMPARED} at a time.</p>
        </div>
        <StrategySwitch />
      </div>
      <ScenarioPresets />
      <ScenarioNotice />

      <ul className="panel divide-y divide-line">
        {saved.map((row) => {
          const { listing: l } = row;
          const checked = comparedIds.includes(l.id);
          return (
            <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
              <label className="flex min-h-11 min-w-0 flex-1 basis-60 items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-navy"
                  aria-label={`Compare ${l.address}`}
                  checked={checked}
                  disabled={!checked && comparedIds.length >= MAX_COMPARED}
                  onChange={() => toggle(l.id)}
                />
                <span>
                  <Link href={`/property/${l.id}`} className="font-medium underline-offset-3 hover:underline">
                    {l.address}
                  </Link>
                  <span className="block text-sm text-muted">
                    {row.rank ? `Rank ${row.rank}` : row.unrankedReason} · {l.city}, {l.state}
                  </span>
                </span>
              </label>
              <p className="text-sm">
                {row.returnPct === null || row.dollars === null ? (
                  "Unavailable"
                ) : (
                  <>
                    <strong className="font-semibold">{percent(row.returnPct)}</strong> {terms.returnName} ·{" "}
                    <strong className="font-semibold">{money(row.dollars)}</strong>
                  </>
                )}
              </p>
              <SaveButton id={l.id} address={l.address} />
            </li>
          );
        })}
      </ul>

      {compared.length >= 2 ? (
        <CompareTable rows={compared} />
      ) : (
        <p className="text-muted">
          {saved.length === 1
            ? "Save one more listing to compare them side by side."
            : "Tick at least two listings to compare them."}
        </p>
      )}
    </div>
  );
}
