"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { bestOf } from "@/lib/best-of";
import type { FlipAnalysis } from "@/lib/finance/flip";
import type { RankedListing } from "@/lib/finance/rank";
import type { RentalAnalysis } from "@/lib/finance/rental";
import { money, percent } from "@/lib/format";
import { checkListing } from "@/lib/quality";
import type { Strategy } from "@/lib/settings";
import { useDeals } from "./deal-provider";

interface Measure {
  label: string;
  value: (row: RankedListing) => number | null;
  format: (n: number) => string;
  /** Which direction is better for the investor. Omitted when neither is. */
  better?: "high" | "low";
}

const flip = (pick: (f: FlipAnalysis) => number) => (r: RankedListing) => (r.flip.ok ? pick(r.flip) : null);
const rental = (pick: (a: RentalAnalysis) => number) => (r: RankedListing) => (r.rental.ok ? pick(r.rental) : null);

const GROUPS: { title: string; strategy?: Strategy; measures: Measure[] }[] = [
  {
    title: "Cost to get in",
    measures: [
      { label: "Purchase price", value: (r) => r.listing.listPrice, format: money, better: "low" },
      { label: "Repair costs", value: flip((f) => f.repairs), format: money, better: "low" },
      { label: "Total invested in a flip", value: flip((f) => f.totalInvested), format: money, better: "low" },
    ],
  },
  {
    title: "As a flip",
    strategy: "flip",
    measures: [
      { label: "After-repair value", value: flip((f) => f.arv), format: money },
      { label: "Net profit", value: flip((f) => f.netProfit), format: money, better: "high" },
      { label: "ROI", value: flip((f) => f.roiPct), format: percent, better: "high" },
      { label: "ARV can fall before a loss", value: flip((f) => f.arvCushionPct), format: percent, better: "high" },
    ],
  },
  {
    title: "As a rental",
    strategy: "hold",
    measures: [
      { label: "Monthly rent", value: rental((a) => a.monthlyRent), format: money, better: "high" },
      { label: "NOI per year", value: rental((a) => a.noi), format: money, better: "high" },
      { label: "Yield on cost", value: rental((a) => a.yieldOnCostPct), format: percent, better: "high" },
    ],
  },
];

/** The chosen strategy's results first, then the other strategy, then what it costs to get in. */
const orderFor = (strategy: Strategy) =>
  [...GROUPS].sort((a, b) => weight(a.strategy, strategy) - weight(b.strategy, strategy));
const weight = (group: Strategy | undefined, chosen: Strategy) => (group === chosen ? 0 : group ? 1 : 2);

/** Length relative to the largest value in the row. Losses get no bar. */
function RelativeBar({ value, values }: { value: number; values: (number | null)[] }) {
  const largest = Math.max(...values.map((v) => v ?? 0));
  if (largest <= 0) return null;
  return (
    <span aria-hidden className="mt-2 ml-auto block h-1.5 w-full max-w-48 rounded-full bg-sunken">
      <span
        className="ml-auto block h-full rounded-full bg-bar-repairs"
        style={{ width: `${(Math.max(value, 0) / largest) * 100}%` }}
      />
    </span>
  );
}

const ROW = "grid border-t border-line first:border-t-0 md:table-row md:[&>*]:border-t md:[&>*]:border-line";

function RowLabel({ children }: { children: ReactNode }) {
  return (
    <th
      role="rowheader"
      scope="row"
      className="col-span-full px-3 pt-2.5 text-left align-top font-normal text-muted md:pb-2.5"
    >
      {children}
    </th>
  );
}

function GroupTitle({ title, span }: { title: string; span: number }) {
  return (
    <tr role="row" className="block bg-paper md:table-row">
      <th
        role="rowheader"
        scope="rowgroup"
        colSpan={span}
        className="block px-3 py-2.5 text-left font-semibold text-ink md:table-cell md:border-t md:border-line"
      >
        {title}
      </th>
    </tr>
  );
}

export function CompareTable({ rows, strategy }: { rows: RankedListing[]; strategy: Strategy }) {
  const { market } = useDeals();
  const columns = { gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` };
  return (
    <section aria-labelledby="compare">
      <h2 id="compare" className="section-title mb-3">
        Side by side
      </h2>
      {/* On phones each row becomes a label above one column per property, so all three stay in
          view. Explicit roles keep it a table for screen readers when its display changes. */}
      <table
        role="table"
        aria-labelledby="compare"
        className="panel block w-full table-fixed border-separate border-spacing-0 overflow-hidden text-sm md:table"
      >
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={ROW} style={columns}>
            <td role="cell" className="hidden w-56 md:table-cell" />
            {rows.map((r) => (
              <th
                key={r.listing.id}
                role="columnheader"
                scope="col"
                className="p-3 text-right align-bottom font-semibold"
              >
                <Link href={`/property/${r.listing.id}`} className="underline-offset-3 hover:underline">
                  {r.listing.address}
                </Link>
                <span className="block font-normal text-muted">
                  {r.listing.city}, {r.listing.state}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {orderFor(strategy).map((g) => (
          <tbody key={g.title} role="rowgroup" className="block md:table-row-group">
            <GroupTitle title={g.title} span={rows.length + 1} />
            {g.measures.map((m) => {
              const values = rows.map(m.value);
              const best = bestOf(values, m.better, m.format);
              return (
                <tr key={m.label} role="row" className={ROW} style={columns}>
                  <RowLabel>{m.label}</RowLabel>
                  {values.map((v, i) => (
                    <td
                      key={rows[i].listing.id}
                      role="cell"
                      className={`px-3 pt-0.5 pb-2.5 text-right md:pt-2.5 ${v !== null && v < 0 ? "text-loss" : ""}`}
                    >
                      {v === null ? (
                        "Unavailable"
                      ) : v === best ? (
                        <strong className="-mr-1.5 rounded bg-accent-soft px-1.5 py-0.5 font-semibold text-accent-strong">
                          {m.format(v)}
                          <span className="sr-only"> (best)</span>
                        </strong>
                      ) : (
                        m.format(v)
                      )}
                      {v !== null && m.better === "high" && <RelativeBar value={v} values={values} />}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        ))}
        <tbody role="rowgroup" className="block md:table-row-group">
          <GroupTitle title="Risk" span={rows.length + 1} />
          {(["data", "deal"] as const).map((kind) => (
            <tr key={kind} role="row" className={ROW} style={columns}>
              <RowLabel>{kind === "data" ? "Verify first" : "Other risks"}</RowLabel>
              {rows.map((r) => {
                const checks = checkListing(r.listing, market).filter((c) => c.kind === kind);
                return (
                  <td key={r.listing.id} role="cell" className="px-3 pt-0.5 pb-2.5 text-right align-top md:pt-2.5">
                    {checks.length === 0 ? (
                      <span className="text-muted">None flagged</span>
                    ) : (
                      <ul className="space-y-1.5">
                        {checks.map((c) => (
                          <li key={c.id}>{c.title}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">
        Green marks the strongest value in each row. Losses are never marked. Bars compare values within a row.
      </p>
    </section>
  );
}
