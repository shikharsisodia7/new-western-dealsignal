"use client";

import { Bookmark, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { RankedListing } from "@/lib/finance/rank";
import { percent } from "@/lib/format";
import type { Check } from "@/lib/quality";
import { useDeals } from "./deal-provider";

export function SaveButton({
  id,
  address,
  look = "standard",
}: {
  id: string;
  address: string;
  /** "icon" for dense rows, "primary" where saving is the main action. */
  look?: "standard" | "icon" | "primary" | "night" | "mint";
}) {
  const { shortlist, toggleSaved } = useDeals();
  const saved = shortlist.includes(id);
  const dark = look === "night" || look === "mint";
  const state = saved
    ? dark
      ? "border-mint bg-night-raised text-mint hover:bg-night-line"
      : "border-accent bg-accent-soft text-accent-strong hover:bg-accent-soft"
    : { primary: "button-primary", night: "button-night", mint: "button-mint", standard: "", icon: "" }[look];
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${saved ? "Remove" : "Save"} ${address}`}
      title={saved ? "Remove from shortlist" : "Save to shortlist"}
      onClick={() => toggleSaved(id)}
      className={`button ${look === "icon" ? "w-11 px-0 md:w-9" : ""} ${state}`}
    >
      <Bookmark aria-hidden className="size-4" fill={saved ? "currentColor" : "none"} />
      {look !== "icon" && (saved ? "Saved" : look === "primary" || look === "mint" ? "Save to shortlist" : "Save")}
    </button>
  );
}

export function WarningIcon() {
  return <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />;
}

export function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ul className="space-y-3">
      {checks.map((c) => (
        <li key={c.id} className="flex gap-2.5">
          <span className="text-caution">
            <WarningIcon />
          </span>
          <div className="text-sm">
            <p className="font-medium">{c.title}</p>
            <p className="mt-0.5 text-muted">{c.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Buttons where exactly one is on. `strong` marks the choice that changes the whole page. */
export function Segmented<T extends string>(props: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  strong?: boolean;
  dark?: boolean;
}) {
  const on = props.dark
    ? "text-night-muted hover:text-white aria-pressed:bg-white aria-pressed:text-night"
    : props.strong
      ? "text-muted hover:text-ink aria-pressed:bg-night aria-pressed:text-white"
      : "text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-raised aria-pressed:ring-1 aria-pressed:ring-control";
  return (
    <div
      role="group"
      aria-label={props.label}
      className={`inline-flex self-start rounded-lg p-1 ${props.dark ? "bg-night-raised" : "bg-sunken"}`}
    >
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === props.value}
          onClick={() => props.onChange(o.value)}
          className={`h-9 rounded-md px-2.5 text-sm sm:px-3 font-medium whitespace-nowrap transition-colors md:h-8 ${on} ${props.strong ? "md:h-9 md:px-5" : ""}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Metric({
  label,
  value,
  note,
  tone = "plain",
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: Tone;
}) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`mt-0.5 text-2xl font-semibold tracking-tight ${TONES[tone]}`}>{value}</dd>
      {note && <dd className="mt-0.5 text-sm text-muted">{note}</dd>}
    </div>
  );
}

type Tone = "plain" | "gain" | "loss";
const TONES: Record<Tone, string> = { plain: "", gain: "text-accent", loss: "text-loss" };

/** Green is reserved for returns that meet the visitor's target, so it always means something. */
export function toneOf(row: RankedListing): Tone {
  if (row.dollars !== null && row.dollars < 0) return "loss";
  return row.meetsTarget ? "gain" : "plain";
}

export function ReturnPill({ row }: { row: RankedListing }) {
  if (row.returnPct === null) return <span className="text-muted">Unavailable</span>;
  const tone = toneOf(row);
  const style = { gain: "bg-accent-soft text-accent-strong", loss: "text-loss", plain: "" }[tone];
  return (
    <span className={`-mr-2 inline-block rounded-md px-2 py-0.5 font-semibold ${style}`}>
      {percent(row.returnPct)}
      {tone === "gain" && <span className="sr-only"> (meets target)</span>}
    </span>
  );
}
