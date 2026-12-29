"use client";

import type { ReactNode } from "react";
import type { Check } from "@/lib/quality";
import { useDeals } from "./deal-provider";

export function SaveButton({ id, address, compact = false }: { id: string; address: string; compact?: boolean }) {
  const { shortlist, toggleSaved } = useDeals();
  const saved = shortlist.includes(id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${saved ? "Remove" : "Save"} ${address}`}
      onClick={() => toggleSaved(id)}
      className={`button ${compact ? "px-3" : ""} ${saved ? "border-navy bg-navy-soft" : ""}`}
    >
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-4"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M4 2.5h8v11l-4-3-4 3z" strokeLinejoin="round" />
      </svg>
      {saved ? "Saved" : "Save"}
    </button>
  );
}

export function WarningIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="mt-0.5 size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M8 2 14.5 13.5h-13z" strokeLinejoin="round" />
      <path d="M8 6.5v3M8 11.4v.2" strokeLinecap="round" />
    </svg>
  );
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
            <p className="text-muted">{c.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Buttons where exactly one is on. */
export function Segmented<T extends string>(props: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={props.label}
      className="inline-flex self-start rounded border border-[#8896a5] bg-surface p-0.5"
    >
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === props.value}
          onClick={() => props.onChange(o.value)}
          className="h-10 rounded-sm px-3.5 text-sm font-medium whitespace-nowrap text-muted hover:text-ink aria-pressed:bg-navy aria-pressed:text-white md:h-9"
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
  tone?: "plain" | "gain" | "loss";
}) {
  const color = { plain: "", gain: "text-gain", loss: "text-loss" }[tone];
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`text-2xl font-semibold tracking-tight ${color}`}>{value}</dd>
      {note && <dd className="mt-0.5 text-sm text-muted">{note}</dd>}
    </div>
  );
}

export const toneOf = (n: number | null) => (n === null ? "plain" : n < 0 ? "loss" : "gain");
