import type { Listing } from "@/lib/types";
import type { Assumptions } from "./assumptions";

export interface Unavailable {
  ok: false;
  /** What is missing or unusable, in words a person can act on. */
  problems: string[];
}

/** Fraction from a percentage: 8 -> 0.08. */
export const rate = (pct: number) => pct / 100;

export function isPositive(n: number | null): n is number {
  return n !== null && Number.isFinite(n) && n > 0;
}

export function isNonNegative(n: number | null): n is number {
  return n !== null && Number.isFinite(n) && n >= 0;
}

/** Yearly tax and insurance rates for a listing's location, or null if we have none. */
export function locationRates(
  listing: Pick<Listing, "city" | "state">,
  a: Assumptions,
): { tax: number; insurance: number } | null {
  const taxes: Partial<Record<string, number>> = a.taxPctByCity;
  const premiums: Partial<Record<string, number>> = a.insurancePctByState;
  const tax = taxes[`${listing.city}, ${listing.state}`];
  const insurance = premiums[listing.state];
  if (tax === undefined || insurance === undefined) return null;
  return { tax: rate(tax), insurance: rate(insurance) * (1 + rate(a.insuranceUpliftPct)) };
}
