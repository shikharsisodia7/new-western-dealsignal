import { money } from "@/lib/format";
import { splitMoney } from "@/lib/money-split";
import type { RankedListing } from "@/lib/finance/rank";
import type { Strategy } from "@/lib/settings";
import { waterfall } from "@/lib/waterfall";

/** Green only when the deal meets the target, as everywhere else. */
type Tone = "income" | "cost" | "subtotal" | "gain" | "short" | "loss";
interface Column {
  label: string;
  from: number;
  to: number;
  tone: Tone;
}

const LIGHT: Record<Tone, string> = {
  income: "bg-bar-price",
  cost: "bg-bar-costs",
  subtotal: "bg-bar-repairs",
  gain: "bg-bar-gain",
  short: "bg-ink",
  loss: "bg-loss",
};
const DARK: Record<Tone, string> = {
  income: "bg-white",
  cost: "bg-[#6d86a0]",
  subtotal: "bg-[#93a9bf]",
  gain: "bg-mint",
  short: "bg-white",
  loss: "bg-coral",
};

const resultTone = (row: RankedListing): Tone =>
  row.dollars !== null && row.dollars < 0 ? "loss" : row.meetsTarget ? "gain" : "short";

const short = (n: number) =>
  Math.abs(n) >= 10_000 ? `${n < 0 ? "\u2212" : ""}$${Math.round(Math.abs(n) / 1000)}k` : money(n);

/** Columns stepping from income down to what is left. Purely visual: the same numbers appear as text nearby. */
function Columns({ columns, dark, className }: { columns: Column[]; dark?: boolean; className: string }) {
  const ends = columns.flatMap((c) => [c.from, c.to]);
  const high = Math.max(0, ...ends);
  const low = Math.min(0, ...ends);
  const y = (v: number) => ((high - v) / (high - low || 1)) * 100;
  const colors = dark ? DARK : LIGHT;
  return (
    <div aria-hidden className="text-center text-xs">
      <div className={`flex gap-2 pt-6 ${low < 0 ? "pb-2" : ""}`}>
        {columns.map((c, i) => {
          const top = y(Math.max(c.from, c.to));
          const next = columns[i + 1];
          const strong = c.tone !== "cost" && c.tone !== "subtotal";
          return (
            <div key={c.label} className={`relative flex-1 ${className}`}>
              <span
                className={`absolute inset-x-0 -translate-y-full pb-1 whitespace-nowrap transition-[top] duration-300 ${strong ? "text-sm font-semibold" : dark ? "text-night-muted" : "text-muted"} ${dark && c.tone === "gain" ? "text-mint" : ""} ${c.tone === "loss" ? (dark ? "text-coral" : "text-loss") : ""}`}
                style={{ top: `${top}%` }}
              >
                {short(c.tone === "cost" ? c.to - c.from : c.to)}
              </span>
              <span
                className={`absolute inset-x-0 min-h-0.5 rounded-sm transition-[top,height] duration-300 ${colors[c.tone]}`}
                style={{ top: `${top}%`, height: `${y(Math.min(c.from, c.to)) - top}%` }}
              />
              {next && (
                <span
                  className={`absolute left-full w-2 border-t border-dashed transition-[top] duration-300 ${dark ? "border-night-muted" : "border-control"}`}
                  style={{ top: `${y(c.to)}%` }}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className={`mt-2 flex gap-2 leading-tight ${dark ? "text-night-muted" : "text-muted"}`}>
        {columns.map((c) => (
          <span key={c.label} className="flex-1">
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Income, three groups of cost, and what is left. */
export function SummaryColumns({ row, strategy }: { row: RankedListing; strategy: Strategy }) {
  const split = splitMoney(row, strategy);
  if (!split) return null;
  const leftAfter = (n: number) => split.income - split.costs.slice(0, n).reduce((sum, c) => sum + c.value, 0);
  const total = leftAfter(split.costs.length);
  const costs = split.costs.map((c, i): Column => ({
    label: c.label === "Buying, holding, selling" ? "Other costs" : c.label,
    from: leftAfter(i),
    to: leftAfter(i + 1),
    tone: "cost",
  }));
  return (
    <Columns
      dark
      className="h-32 md:h-40 xl:h-52"
      columns={[
        { label: split.incomeLabel, from: 0, to: split.income, tone: "income" },
        ...costs,
        { label: split.remainder.label, from: 0, to: total, tone: resultTone(row) },
      ]}
    />
  );
}

const LABELS: Record<string, string> = {
  arv: "Resale value",
  price: "Price",
  repairs: "Repairs",
  spread: "Gross spread",
  buying: "Buying",
  holding: "Holding",
  selling: "Selling",
  profit: "Net profit",
  rent: "Yearly rent",
  vacancy: "Vacancy",
  effective: "Effective rent",
  management: "Manager",
  tax: "Tax",
  insurance: "Insurance",
  maintenance: "Upkeep",
  noi: "NOI",
};

/** Every step of the calculation. */
export function FullColumns({ row, strategy }: { row: RankedListing; strategy: Strategy }) {
  const columns = waterfall(row, strategy).map((s): Column => ({
    label: LABELS[s.id],
    from: s.from,
    to: s.to,
    tone: s.kind === "result" ? resultTone(row) : s.kind,
  }));
  return <Columns columns={columns} className="h-52" />;
}
