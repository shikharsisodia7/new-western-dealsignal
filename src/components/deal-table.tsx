"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useMemo } from "react";
import { applyFilters, NO_FILTERS, type SortKey } from "@/lib/filters";
import type { RankedListing } from "@/lib/finance/rank";
import { money } from "@/lib/format";
import { describeFacts, TERMS } from "@/lib/labels";
import { checkListing } from "@/lib/quality";
import { useDeals } from "./deal-provider";
import { FilterBar } from "./filter-bar";
import { MoneyBar } from "./money-bar";
import { PropertyLink } from "./property-link";
import { ReturnPill, SaveButton, WarningIcon } from "./ui";

const lossColor = (n: number | null) => (n === null ? "text-muted" : n < 0 ? "text-loss" : "");
const orUnavailable = (n: number | null) => (n === null ? "Unavailable" : money(n));

function DataFlag({ row }: { row: RankedListing }) {
  const { market } = useDeals();
  const titles = checkListing(row.listing, market)
    .filter((c) => c.kind === "data")
    .map((c) => c.title);
  if (titles.length === 0) return null;
  return (
    <span title={titles.join("\n")} className="inline-flex gap-1.5 text-sm whitespace-nowrap text-caution">
      <WarningIcon /> {titles.length} to verify
    </span>
  );
}

/** A column heading that sorts. The first key is used first, and a second click uses the other. */
function SortHeader({ label, keys, ascending }: { label: string; keys: SortKey[]; ascending: SortKey[] }) {
  const { filters, setFilters } = useDeals();
  const active = keys.includes(filters.sort);
  const up = ascending.includes(filters.sort);
  const next = active && keys.length > 1 ? keys.find((k) => k !== filters.sort)! : keys[0];
  const Icon = !active ? ChevronsUpDown : up ? ArrowUp : ArrowDown;
  const leading = keys[0] === "rank";
  return (
    <th
      scope="col"
      aria-sort={active ? (up ? "ascending" : "descending") : undefined}
      className={leading ? "" : "text-right"}
    >
      <button
        type="button"
        onClick={() => setFilters({ ...filters, sort: next })}
        className={`-mx-1.5 inline-flex h-7 items-center gap-1 rounded whitespace-nowrap px-1.5 font-medium transition-colors hover:bg-sunken hover:text-ink ${active ? "text-ink" : ""}`}
      >
        {label}
        <Icon aria-hidden className="size-3.5" />
      </button>
    </th>
  );
}

function RankCell({ row }: { row: RankedListing }) {
  if (row.rank !== null) return <span className="font-semibold">{row.rank}</span>;
  return <span className="text-muted">{row.listing.status === "Pending" ? "Pending" : "None"}</span>;
}

export function DealTable() {
  const { ranked, filters, setFilters, settings } = useDeals();
  const terms = TERMS[settings.strategy];
  const rows = useMemo(() => applyFilters(ranked, filters, settings.rankBy), [ranked, filters, settings.rankBy]);

  return (
    <section aria-labelledby="all-listings" className="min-h-dvh pt-4">
      <h2 id="all-listings" className="section-title mb-3">
        All listings
      </h2>
      <FilterBar shown={rows.length} />

      {rows.length === 0 ? (
        <div className="panel mt-3 px-6 py-12 text-center">
          <p className="font-medium">No listings match these filters</p>
          <p className="mt-1 text-sm text-muted">Remove a filter above, or start again.</p>
          <button type="button" className="button mt-4" onClick={() => setFilters(NO_FILTERS)}>
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <div className="panel mt-3 hidden overflow-clip md:block">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr className="border-b border-line bg-paper/60 [&>th]:px-3 [&>th]:py-2 [&>th]:font-medium">
                  <SortHeader label="Rank" keys={["rank"]} ascending={["rank"]} />
                  <th scope="col">Property</th>
                  <SortHeader label="Price" keys={["priceLow", "priceHigh"]} ascending={["priceLow"]} />
                  <SortHeader label={terms.returnName} keys={["return"]} ascending={[]} />
                  <SortHeader label={terms.dollarsName} keys={["dollars"]} ascending={[]} />
                  <th scope="col" className="hidden w-32 min-[86rem]:table-cell">
                    {settings.strategy === "flip" ? "Resale value split" : "Rent split"}
                  </th>
                  <SortHeader label="Days" keys={["newest", "oldest"]} ascending={["newest"]} />
                  <th scope="col">
                    <span className="sr-only">Save</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.listing.id}
                    className="border-b border-line transition-colors last:border-0 hover:bg-paper [&>td]:px-3 [&>td]:py-3"
                  >
                    <td>
                      <RankCell row={row} />
                    </td>
                    <th scope="row" className="px-3 py-3 text-left font-normal">
                      <span className="flex flex-wrap items-baseline gap-x-3">
                        <PropertyLink id={row.listing.id} className="font-semibold underline-offset-3 hover:underline">
                          {row.listing.address}
                        </PropertyLink>
                        <DataFlag row={row} />
                      </span>
                      <span className="block text-muted">
                        {row.listing.city}, {row.listing.state} · {describeFacts(row.listing)}
                      </span>
                    </th>
                    <td className="text-right">{orUnavailable(row.listing.listPrice)}</td>
                    <td className="text-right">
                      <ReturnPill row={row} />
                    </td>
                    <td className={`text-right font-semibold ${lossColor(row.dollars)}`}>
                      {orUnavailable(row.dollars)}
                    </td>
                    <td className="hidden min-[86rem]:table-cell">
                      <MoneyBar row={row} strategy={settings.strategy} />
                    </td>
                    <td className="text-right text-muted">{row.listing.daysListed ?? "Unknown"}</td>
                    <td className="text-right">
                      <SaveButton look="icon" id={row.listing.id} address={row.listing.address} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="panel mt-3 divide-y divide-line md:hidden">
            {rows.map((row) => (
              <li key={row.listing.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <PropertyLink id={row.listing.id} className="font-medium underline underline-offset-3">
                      {row.listing.address}
                    </PropertyLink>
                    <p className="text-sm text-muted">
                      {row.rank ? `Rank ${row.rank}` : row.unrankedReason} · {row.listing.city}, {row.listing.state}
                    </p>
                    <p className="text-sm text-muted">{describeFacts(row.listing)}</p>
                    <DataFlag row={row} />
                  </div>
                  <SaveButton look="icon" id={row.listing.id} address={row.listing.address} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm [&_dt]:text-muted">
                  <div>
                    <dt>Price</dt>
                    <dd className="py-0.5">{orUnavailable(row.listing.listPrice)}</dd>
                  </div>
                  <div>
                    <dt>{terms.returnName}</dt>
                    <dd className="-ml-2">
                      <ReturnPill row={row} />
                    </dd>
                  </div>
                  <div>
                    <dt>{terms.dollarsName}</dt>
                    <dd className={`py-0.5 font-semibold ${lossColor(row.dollars)}`}>{orUnavailable(row.dollars)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
