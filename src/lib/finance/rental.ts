import type { Listing } from "@/lib/types";
import type { Assumptions, Scenario } from "./assumptions";
import { isNonNegative, isPositive, locationRates, rate, type Unavailable } from "./inputs";

export interface RentalAnalysis {
  ok: true;
  purchasePrice: number;
  repairs: number;
  buyingCosts: number;
  costBasis: number;
  monthlyRent: number;
  scheduledRent: number;
  vacancyLoss: number;
  effectiveRent: number;
  management: number;
  propertyTax: number;
  insurance: number;
  maintenance: number;
  operatingExpenses: number;
  noi: number;
  grossYieldPct: number;
  yieldOnCostPct: number;
  /** Monthly rent at which NOI is zero. Null when no rent could cover the costs. */
  breakEvenRent: number | null;
  /** Purchase price at which yield on cost equals the investor's target. Can be negative. */
  maxOffer: number;
}

export function analyzeRental(listing: Listing, a: Assumptions, s: Scenario): RentalAnalysis | Unavailable {
  const { listPrice, arvEstimate, repairEstimate, rentEstimateMonthly } = listing;
  const rates = locationRates(listing, a);

  if (
    !isPositive(listPrice) ||
    !isPositive(arvEstimate) ||
    !isNonNegative(repairEstimate) ||
    !isPositive(rentEstimateMonthly) ||
    !rates
  ) {
    const problems: string[] = [];
    if (!isPositive(listPrice)) problems.push("No usable list price");
    if (!isPositive(arvEstimate)) problems.push("No usable after-repair value");
    if (!isNonNegative(repairEstimate)) problems.push("No usable repair estimate");
    if (!isPositive(rentEstimateMonthly)) problems.push("No usable rent estimate");
    if (!rates) problems.push(`No tax or insurance rate for ${listing.city}, ${listing.state}`);
    return { ok: false, problems };
  }

  const repairs = repairEstimate * (1 + rate(s.repairPct));
  const buyingCosts = listPrice * rate(a.buyingPct);
  const costBasis = listPrice + repairs + buyingCosts;

  const monthlyRent = rentEstimateMonthly * (1 + rate(s.rentPct));
  const scheduledRent = monthlyRent * 12;
  const vacancyLoss = scheduledRent * Math.min(rate(a.vacancyPct + s.vacancyPts), 1);
  const effectiveRent = scheduledRent - vacancyLoss;

  // Once renovated, tax, insurance and upkeep follow the repaired value. They use the
  // listing's own ARV, not the scenario's: a lower resale value does not cut the bills.
  const management = effectiveRent * rate(a.managementPct);
  const propertyTax = arvEstimate * rates.tax;
  const insurance = arvEstimate * rates.insurance;
  const maintenance = arvEstimate * rate(a.maintenancePct);
  const fixedExpenses = propertyTax + insurance + maintenance;
  const operatingExpenses = management + fixedExpenses;
  const noi = effectiveRent - operatingExpenses;

  // Share of each scheduled dollar that is left after vacancy and management.
  const keptShare = Math.max(1 - rate(a.vacancyPct + s.vacancyPts), 0) * (1 - rate(a.managementPct));

  return {
    ok: true,
    purchasePrice: listPrice,
    repairs,
    buyingCosts,
    costBasis,
    monthlyRent,
    scheduledRent,
    vacancyLoss,
    effectiveRent,
    management,
    propertyTax,
    insurance,
    maintenance,
    operatingExpenses,
    noi,
    grossYieldPct: (scheduledRent / costBasis) * 100,
    yieldOnCostPct: (noi / costBasis) * 100,
    breakEvenRent: keptShare > 0 ? fixedExpenses / keptShare / 12 : null,
    maxOffer: (noi / rate(a.targetYieldPct) - repairs) / (1 + rate(a.buyingPct)),
  };
}
