"use client";

import Link from "next/link";
import { money, percent, rateText } from "@/lib/format";
import { targetFor, TERMS } from "@/lib/labels";
import { cashIn, spreadTrap, ticks } from "@/lib/market";
import { useDeals } from "./deal-provider";
import { toneOf } from "./ui";

const DOT = {
  gain: "bg-bar-gain",
  plain: "bg-bar-costs",
  loss: "bg-loss",
};

/** Every available deal by cash needed and return, so the ones above the target stand out. */
export function MarketMap() {
  const { ranked, settings } = useDeals();
  const { strategy } = settings;
  const terms = TERMS[strategy];
  const target = targetFor(settings);
  const points = ranked.flatMap((row) => {
    const x = cashIn(row, strategy);
    return row.rank === null || x === null || row.returnPct === null ? [] : [{ row, x, y: row.returnPct }];
  });
  if (points.length === 0) return null;

  const xs = points.map((p) => p.x);
  const ys = [...points.map((p) => p.y), target, 0];
  const pad = (Math.max(...ys) - Math.min(...ys)) * 0.08;
  const [x0, x1] = [Math.min(...xs) * 0.62, Math.max(...xs) * 1.05];
  const [y0, y1] = [Math.min(...ys) - pad, Math.max(...ys) + pad];
  const left = (v: number) => `${((v - x0) / (x1 - x0)) * 100}%`;
  const top = (v: number) => `${((y1 - v) / (y1 - y0)) * 100}%`;

  const passing = points.filter((p) => p.row.meetsTarget).length;
  const losing = points.filter((p) => toneOf(p.row) === "loss").length;
  const trap = spreadTrap(ranked);

  return (
    <section
      aria-labelledby="market"
      className="panel grid gap-6 p-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:p-6"
    >
      <div>
        <h2 id="market" className="section-title">
          Every deal against your target
        </h2>
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-4 text-sm lg:block lg:space-y-4">
          <div className="flex items-baseline gap-3">
            <dt className="order-2 text-muted">
              reach {rateText(target)} {terms.targetUnit}
            </dt>
            <dd className="min-w-8 text-3xl font-semibold tracking-tight text-accent">{passing}</dd>
          </div>
          <div className="flex items-baseline gap-3">
            <dt className="order-2 text-muted">fall short</dt>
            <dd className="min-w-8 text-3xl font-semibold tracking-tight">{points.length - passing - losing}</dd>
          </div>
          <div className="flex items-baseline gap-3">
            <dt className="order-2 text-muted">lose money</dt>
            <dd className="min-w-8 text-3xl font-semibold tracking-tight text-loss">{losing}</dd>
          </div>
        </dl>
        {strategy === "flip" && trap.losesMoney > 0 && (
          <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
            <strong className="font-semibold text-ink">Watch the spread.</strong> {trap.looksGood} of {ranked.length}{" "}
            listings look profitable on price and repairs alone. {trap.losesMoney} of those lose money after every cost.
          </p>
        )}
      </div>

      {/* The list below holds the same numbers as text, so the plot is hidden from screen readers. */}
      <div aria-hidden className="min-w-0 text-xs text-muted">
        <p className="mb-2 font-medium">{terms.returnName}</p>
        <div className="relative ml-9 h-64 border-b border-l border-line lg:h-72">
          {ticks(y0, y1, 5).map((v) => (
            <span key={v} className="absolute inset-x-0 border-t border-line/70" style={{ top: top(v) }}>
              <span className="absolute right-full -translate-y-1/2 pr-2">{percent(v, 0)}</span>
            </span>
          ))}
          <span className="absolute inset-x-0 top-0 bg-accent-soft/50" style={{ height: top(target) }} />
          <span className="absolute inset-x-0 border-t-2 border-dashed border-accent" style={{ top: top(target) }}>
            <span className="absolute right-1 bottom-1 font-semibold text-accent-strong">
              Your {rateText(target)} target
            </span>
          </span>
          {ticks(x0, x1, 5).map((v) => (
            <span key={v} className="absolute top-full -translate-x-1/2 pt-2" style={{ left: left(v) }}>
              ${Math.round(v / 1000)}k
            </span>
          ))}
          {points.map(({ row, x, y }) => {
            const lead = row.rank !== null && row.rank <= 3;
            // The label goes on the left when another deal sits where it would go on the right.
            const crowded = points.some(
              (p) => p.x > x && (p.x - x) / (x1 - x0) < 0.24 && Math.abs(p.y - y) / (y1 - y0) < 0.07,
            );
            return (
              <Link
                key={row.listing.id}
                href={`/property/${row.listing.id}`}
                tabIndex={-1}
                prefetch={false}
                className={`group absolute -translate-1/2 transition-[left,top] duration-500 hover:z-20 ${lead ? "z-10" : ""}`}
                style={{ left: left(x), top: top(y) }}
              >
                <span
                  className={`grid place-items-center rounded-full border-2 border-surface transition-transform group-hover:scale-125 ${lead ? "size-7 bg-night text-xs font-semibold text-white" : `size-4 ${DOT[toneOf(row)]}`}`}
                >
                  {lead && row.rank}
                </span>
                {lead && (
                  <span
                    className={`absolute top-1/2 hidden -translate-y-1/2 px-1.5 font-semibold whitespace-nowrap text-ink group-hover:opacity-0 lg:block ${crowded ? "right-full" : "left-full"}`}
                  >
                    {row.listing.address}
                  </span>
                )}
                <span className="pointer-events-none invisible absolute bottom-full hidden sm:block left-1/2 mb-2 -translate-x-1/2 rounded-md bg-night px-3 py-2 text-left whitespace-nowrap text-white opacity-0 shadow-float transition-opacity group-hover:visible group-hover:opacity-100">
                  <span className="block font-semibold">{row.listing.address}</span>
                  <span className="text-night-muted">
                    {percent(y)} on {money(x)}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
        <p className="mt-8 text-right font-medium">Cash needed</p>
      </div>
    </section>
  );
}
