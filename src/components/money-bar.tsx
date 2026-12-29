import type { RankedListing } from "@/lib/finance/rank";
import { money } from "@/lib/format";
import { splitMoney, type Part } from "@/lib/money-split";
import type { Strategy } from "@/lib/settings";

const COLORS: Record<Part, string> = {
  price: "bg-bar-price",
  repairs: "bg-bar-repairs",
  costs: "bg-bar-costs",
  gain: "bg-bar-gain",
  loss: "bg-loss",
};

interface Props {
  row: RankedListing;
  strategy: Strategy;
  legend?: boolean;
}

export function MoneyBar({ row, strategy, legend = false }: Props) {
  const split = splitMoney(row, strategy);
  if (!split) return null;

  const all = [...split.costs, split.remainder];
  const width = split.drawn.reduce((sum, s) => sum + s.value, 0);
  const summary = `${split.incomeLabel} ${money(split.income)}: ${all.map((s) => `${s.label.toLowerCase()} ${money(s.value)}`).join(", ")}`;

  return (
    <div>
      <div role="img" aria-label={summary} className="flex h-3 gap-0.5 overflow-hidden rounded-r">
        {split.drawn.map((s) => (
          <div
            key={s.label}
            title={`${s.label}: ${money(s.value)}`}
            className={COLORS[s.part]}
            style={{ width: `${(s.value / width) * 100}%` }}
          />
        ))}
      </div>
      {legend && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          {all.map((s) => (
            <li key={s.label} className="flex items-center gap-2">
              <span aria-hidden className={`size-2.5 rounded-xs ${COLORS[s.part]}`} />
              {s.label} <span className="text-ink">{money(s.value)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const KEYS: Record<Strategy, { intro: string; items: [Part, string][] }> = {
  flip: {
    intro: "Each bar splits the resale value into",
    items: [
      ["price", "price"],
      ["repairs", "repairs"],
      ["costs", "buying, holding and selling"],
      ["gain", "profit"],
      ["loss", "loss"],
    ],
  },
  hold: {
    intro: "Each bar splits the yearly rent into",
    items: [
      ["price", "tax and insurance"],
      ["repairs", "upkeep and management"],
      ["costs", "vacancy"],
      ["gain", "NOI"],
      ["loss", "shortfall"],
    ],
  },
};

/** One color key for a group of bars. */
export function MoneyKey({ strategy }: { strategy: Strategy }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      <p>{KEYS[strategy].intro}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {KEYS[strategy].items.map(([part, label]) => (
          <li key={part} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-2.5 rounded-xs ${COLORS[part]}`} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
