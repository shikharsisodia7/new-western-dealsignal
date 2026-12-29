"use client";

import { useMemo } from "react";
import { applyFilters, NO_FILTERS } from "@/lib/filters";
import type { RankedListing } from "@/lib/finance/rank";
import { money, percent } from "@/lib/format";
import { describeFacts, TERMS } from "@/lib/labels";
import { checkListing } from "@/lib/quality";
import { useDeals } from "./deal-provider";
import { FilterBar } from "./filter-bar";
import { MoneyBar } from "./money-bar";
import { PropertyLink } from "./property-link";
import { SaveButton, WarningIcon } from "./ui";

const colorOf = (n: number | null) => (n === null ? "text-muted" : n < 0 ? "text-loss" : "text-gain");
const orUnavailable = (n: number | null, format: (n: number) => string) => (n === null ? "Unavailable" : format(n));

function DataFlag({ row }: { row: RankedListing }) {
  const { market } = useDeals();
  const count = checkListing(row.listing, market).filter((c) => c.kind === "data").length;
  if (count === 0) return null;
  return (
    <span className="flex gap-1.5 text-sm text-caution">
      <WarningIcon /> {count} to verify
    </span>
  );
}

export function DealTable() {
  const { ranked, filters, setFilters, settings } = useDeals();
  const terms = TERMS[settings.strategy];
  const rows = useMemo(() => applyFilters(ranked, filters, settings.rankBy), [ranked, filters, settings.rankBy]);

  return (
    <section aria-labelledby="all-listings" className="pt-4">
      <h2 id="all-listings" className="mb-3 text-xl font-semibold tracking-tight">
        All listings
      </h2>
      <FilterBar shown={rows.length} />

      {rows.length === 0 ? (
        <div className="panel mt-3 p-8 text-center">
          <p className="font-medium">No listings match these filters</p>
          <p className="mt-1 text-sm text-muted">Raise the highest price or lower the return you need.</p>
          <button type="button" className="button mt-4" onClick={() => setFilters(NO_FILTERS)}>
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <div className="panel mt-3 hidden md:block">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr className="border-b border-line [&>th]:px-3 [&>th]:py-2.5 [&>th]:font-medium">
                  <th scope="col">Rank</th>
                  <th scope="col">Property</th>
                  <th scope="col" className="text-right">
                    Price
                  </th>
                  <th scope="col" className="text-right">
                    {terms.returnName}
                  </th>
                  <th scope="col" className="text-right">
                    {terms.dollarsName}
                  </th>
                  <th scope="col" className="hidden w-44 lg:table-cell">
                    {settings.strategy === "flip" ? "Where resale value goes" : "Where rent goes"}
                  </th>
                  <th scope="col" className="text-right">
                    Days
                  </th>
                  <th scope="col">
                    <span className="sr-only">Save</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.listing.id}
                    className="border-b border-line last:border-0 hover:bg-paper [&>td]:px-3 [&>td]:py-2.5"
                  >
                    <td className="text-base font-semibold">
                      {row.rank ?? (
                        <span className="text-sm font-normal text-muted">
                          {row.listing.status === "Pending" ? "Pending" : "None"}
                        </span>
                      )}
                    </td>
                    <th scope="row" className="px-3 py-2.5 text-left font-normal">
                      <PropertyLink id={row.listing.id} className="font-medium underline-offset-3 hover:underline">
                        {row.listing.address}
                      </PropertyLink>
                      <span className="block text-muted">
                        {row.listing.city}, {row.listing.state} · {describeFacts(row.listing)}
                      </span>
                      <DataFlag row={row} />
                    </th>
                    <td className="text-right">{orUnavailable(row.listing.listPrice, money)}</td>
                    <td className={`text-right text-base font-semibold ${colorOf(row.returnPct)}`}>
                      {orUnavailable(row.returnPct, percent)}
                    </td>
                    <td className={`text-right text-base font-semibold ${colorOf(row.dollars)}`}>
                      {orUnavailable(row.dollars, money)}
                    </td>
                    <td className="hidden lg:table-cell">
                      <MoneyBar row={row} strategy={settings.strategy} />
                    </td>
                    <td className="text-right">{row.listing.daysListed ?? "Unknown"}</td>
                    <td className="text-right">
                      <SaveButton compact id={row.listing.id} address={row.listing.address} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.listing.id} className="panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <PropertyLink id={row.listing.id} className="font-medium underline underline-offset-3">
                      {row.listing.address}
                    </PropertyLink>
                    <p className="text-sm text-muted">
                      {row.rank ? `Rank ${row.rank}` : row.unrankedReason} · {row.listing.city}, {row.listing.state}
                    </p>
                    <p className="text-sm text-muted">{describeFacts(row.listing)}</p>
                  </div>
                  <SaveButton compact id={row.listing.id} address={row.listing.address} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 [&_dt]:text-sm [&_dt]:text-muted">
                  <div>
                    <dt>Price</dt>
                    <dd>{orUnavailable(row.listing.listPrice, money)}</dd>
                  </div>
                  <div>
                    <dt>{terms.returnName}</dt>
                    <dd className={`font-semibold ${colorOf(row.returnPct)}`}>
                      {orUnavailable(row.returnPct, percent)}
                    </dd>
                  </div>
                  <div>
                    <dt>{terms.dollarsName}</dt>
                    <dd className={`font-semibold ${colorOf(row.dollars)}`}>{orUnavailable(row.dollars, money)}</dd>
                  </div>
                </dl>
                <div className="mt-2">
                  <DataFlag row={row} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
