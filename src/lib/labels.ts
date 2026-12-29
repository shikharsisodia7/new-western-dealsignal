import type { Settings, Strategy } from "./settings";
import type { Scenario } from "./finance/assumptions";
import type { Listing } from "./types";
import { number } from "./format";

export const TERMS: Record<Strategy, { name: string; returnName: string; dollarsName: string; targetUnit: string }> = {
  flip: { name: "Fix and flip", returnName: "ROI", dollarsName: "Net profit", targetUnit: "ROI" },
  hold: { name: "Buy and hold", returnName: "Yield on cost", dollarsName: "NOI per year", targetUnit: "yield" },
};

/** "Estimated ROI", "Estimated net profit": says plainly that a headline figure is not a promise. */
export function estimated(name: string): string {
  return `Estimated ${/^[A-Z]{2}/.test(name) ? name : name.toLowerCase()}`;
}

export function targetFor(s: Settings): number {
  return s.strategy === "flip" ? s.assumptions.targetFlipRoiPct : s.assumptions.targetYieldPct;
}

export function describeFacts(l: Listing): string {
  const show = (n: number | null, unit: string) => (n === null ? `? ${unit}` : `${number(n)} ${unit}`);
  return [l.propertyType, show(l.beds, "bd"), show(l.baths, "ba"), show(l.sqft, "sqft")].join(" · ");
}

const signed = (n: number) => `${n > 0 ? "+" : "\u2212"}${Math.abs(n)}`;

export function describeScenario(s: Scenario): string {
  const parts: string[] = [];
  if (s.repairPct) parts.push(`repairs ${signed(s.repairPct)}%`);
  if (s.arvPct) parts.push(`ARV ${signed(s.arvPct)}%`);
  if (s.rentPct) parts.push(`rent ${signed(s.rentPct)}%`);
  if (s.vacancyPts) parts.push(`vacancy ${signed(s.vacancyPts)} points`);
  return parts.length ? parts.join(", ") : "baseline";
}

export const PRESETS: { id: string; label: string; scenario: Scenario; strategies: Strategy[] }[] = [
  {
    id: "base",
    label: "Baseline",
    scenario: { repairPct: 0, arvPct: 0, rentPct: 0, vacancyPts: 0 },
    strategies: ["flip", "hold"],
  },
  {
    id: "repairs",
    label: "Repairs +20%",
    scenario: { repairPct: 20, arvPct: 0, rentPct: 0, vacancyPts: 0 },
    strategies: ["flip", "hold"],
  },
  {
    id: "arv",
    label: "ARV \u221210%",
    scenario: { repairPct: 0, arvPct: -10, rentPct: 0, vacancyPts: 0 },
    strategies: ["flip"],
  },
  {
    id: "both",
    label: "Both",
    scenario: { repairPct: 20, arvPct: -10, rentPct: 0, vacancyPts: 0 },
    strategies: ["flip"],
  },
  {
    id: "rent",
    label: "Rent \u221210%",
    scenario: { repairPct: 0, arvPct: 0, rentPct: -10, vacancyPts: 0 },
    strategies: ["hold"],
  },
  {
    id: "vacancy",
    label: "Vacancy +10 pts",
    scenario: { repairPct: 0, arvPct: 0, rentPct: 0, vacancyPts: 10 },
    strategies: ["hold"],
  },
];
