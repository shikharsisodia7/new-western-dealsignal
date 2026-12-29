import type { Listing } from "@/lib/types";
import type { Assumptions, Scenario } from "./assumptions";
import { isNonNegative, isPositive, locationRates, rate, type Unavailable } from "./inputs";

export interface FlipAnalysis {
  ok: true;
  purchasePrice: number;
  repairs: number;
  arv: number;
  grossSpread: number;
  buyingCosts: number;
  holdingCosts: number;
  sellingCosts: number;
  totalInvested: number;
  netProfit: number;
  roiPct: number;
  /** Resale value at which net profit is zero. */
  breakEvenArv: number;
  /** How far ARV can fall before the deal loses money. Negative if it already does. */
  arvCushionPct: number;
  /** Purchase price at which ROI equals the investor's target. Can be negative. */
  maxOffer: number;
}

export function analyzeFlip(listing: Listing, a: Assumptions, s: Scenario): FlipAnalysis | Unavailable {
  const { listPrice, arvEstimate, repairEstimate } = listing;
  const rates = locationRates(listing, a);

  if (!isPositive(listPrice) || !isPositive(arvEstimate) || !isNonNegative(repairEstimate) || !rates) {
    const problems: string[] = [];
    if (!isPositive(listPrice)) problems.push("No usable list price");
    if (!isPositive(arvEstimate)) problems.push("No usable after-repair value");
    if (!isNonNegative(repairEstimate)) problems.push("No usable repair estimate");
    if (!rates) problems.push(`No tax or insurance rate for ${listing.city}, ${listing.state}`);
    return { ok: false, problems };
  }

  const repairs = repairEstimate * (1 + rate(s.repairPct));
  const arv = arvEstimate * (1 + rate(s.arvPct));

  // Taxes and insurance during the renovation are based on the purchase price.
  const monthlyRateOnPrice = (rates.tax + rates.insurance) / 12;
  const buyingCosts = listPrice * rate(a.buyingPct);
  const holdingCosts = a.holdingMonths * (listPrice * monthlyRateOnPrice + a.carryMonthly);
  const sellingCosts = arv * rate(a.sellingPct);

  const totalInvested = listPrice + repairs + buyingCosts + holdingCosts;
  const netProfit = arv - totalInvested - sellingCosts;
  const breakEvenArv = totalInvested / (1 - rate(a.sellingPct));

  // ROI = target when invested = sale proceeds / (1 + target). Solve that for price.
  const affordableInvestment = (arv - sellingCosts) / (1 + rate(a.targetFlipRoiPct));
  const costPerPriceDollar = 1 + rate(a.buyingPct) + a.holdingMonths * monthlyRateOnPrice;
  const maxOffer = (affordableInvestment - repairs - a.holdingMonths * a.carryMonthly) / costPerPriceDollar;

  return {
    ok: true,
    purchasePrice: listPrice,
    repairs,
    arv,
    grossSpread: arv - listPrice - repairs,
    buyingCosts,
    holdingCosts,
    sellingCosts,
    totalInvested,
    netProfit,
    roiPct: (netProfit / totalInvested) * 100,
    breakEvenArv,
    arvCushionPct: ((arv - breakEvenArv) / arv) * 100,
    maxOffer,
  };
}
