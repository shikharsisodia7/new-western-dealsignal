import Link from "next/link";
import { money, percent, rateText } from "@/lib/format";
import type { RankedListing } from "@/lib/finance/rank";
import { locationRates } from "@/lib/finance/inputs";
import type { Settings } from "@/lib/settings";

type Origin = "Listing" | "Modeled" | "Result";
interface Line {
  label: string;
  how: string;
  amount: string;
  origin: Origin;
}

function flipLines(row: RankedListing, s: Settings): Line[] {
  const { flip: f, listing } = row;
  const rates = locationRates(listing, s.assumptions);
  if (!f.ok || !rates) return [];
  const a = s.assumptions;
  const carryRate = percent((rates.tax + rates.insurance) * 100, 2);
  return [
    {
      label: "After-repair value (ARV)",
      how: s.scenario.arvPct
        ? `Listing estimate, ${percent(s.scenario.arvPct, 0)} change in this scenario`
        : "Listing estimate",
      amount: money(f.arv),
      origin: "Listing",
    },
    { label: "Purchase price", how: "Asking price, paid in cash", amount: money(-f.purchasePrice), origin: "Listing" },
    {
      label: "Repairs",
      how: s.scenario.repairPct
        ? `Listing estimate, ${percent(s.scenario.repairPct, 0)} change in this scenario`
        : "Listing estimate",
      amount: money(-f.repairs),
      origin: "Listing",
    },
    { label: "Gross spread", how: "ARV less price less repairs", amount: money(f.grossSpread), origin: "Result" },
    { label: "Buying costs", how: `${a.buyingPct}% of price`, amount: money(-f.buyingCosts), origin: "Modeled" },
    {
      label: "Holding costs",
      how: `${a.holdingMonths} months of tax and insurance (${carryRate} of price a year) plus ${money(a.carryMonthly)} a month`,
      amount: money(-f.holdingCosts),
      origin: "Modeled",
    },
    { label: "Selling costs", how: `${a.sellingPct}% of ARV`, amount: money(-f.sellingCosts), origin: "Modeled" },
    { label: "Net profit", how: "Gross spread less all three costs", amount: money(f.netProfit), origin: "Result" },
    {
      label: "Total invested",
      how: "Price, repairs, buying and holding costs",
      amount: money(f.totalInvested),
      origin: "Result",
    },
    { label: "ROI", how: "Net profit divided by total invested", amount: percent(f.roiPct), origin: "Result" },
  ];
}

function rentalLines(row: RankedListing, s: Settings): Line[] {
  const { rental: r, listing } = row;
  const rates = locationRates(listing, s.assumptions);
  if (!r.ok || !rates) return [];
  const a = s.assumptions;
  return [
    {
      label: "Scheduled rent",
      how: `${money(r.monthlyRent)} a month for 12 months${s.scenario.rentPct ? `, after a ${percent(s.scenario.rentPct, 0)} change in this scenario` : ""}`,
      amount: money(r.scheduledRent),
      origin: "Listing",
    },
    {
      label: "Vacancy",
      how: `${rateText(a.vacancyPct + s.scenario.vacancyPts)} of rent`,
      amount: money(-r.vacancyLoss),
      origin: "Modeled",
    },
    { label: "Effective rent", how: "Scheduled rent less vacancy", amount: money(r.effectiveRent), origin: "Result" },
    {
      label: "After-repair value (ARV)",
      how: "Listing estimate. Not income: tax, insurance and maintenance are based on it",
      amount: money(listing.arvEstimate ?? 0),
      origin: "Listing",
    },
    {
      label: "Management",
      how: `${a.managementPct}% of effective rent`,
      amount: money(-r.management),
      origin: "Modeled",
    },
    {
      label: "Property tax",
      how: `${percent(rates.tax * 100, 2)} of ARV, the rate for ${listing.city}`,
      amount: money(-r.propertyTax),
      origin: "Modeled",
    },
    {
      label: "Insurance",
      how: `${percent(rates.insurance * 100, 2)} of ARV, the rate for ${listing.state} plus ${a.insuranceUpliftPct}% for landlords`,
      amount: money(-r.insurance),
      origin: "Modeled",
    },
    {
      label: "Maintenance and replacements",
      how: `${a.maintenancePct}% of ARV`,
      amount: money(-r.maintenance),
      origin: "Modeled",
    },
    {
      label: "Net operating income (NOI)",
      how: "Effective rent less the four expenses, before any mortgage or income tax",
      amount: money(r.noi),
      origin: "Result",
    },
    {
      label: "Total acquisition cost",
      how: `Price ${money(r.purchasePrice)}, repairs ${money(r.repairs)}, buying costs ${money(r.buyingCosts)}`,
      amount: money(r.costBasis),
      origin: "Result",
    },
    {
      label: "Gross rental yield",
      how: "Scheduled rent divided by total acquisition cost",
      amount: percent(r.grossYieldPct),
      origin: "Result",
    },
    {
      label: "Yield on cost",
      how: "NOI divided by total acquisition cost. Not a cap rate, which divides by market value",
      amount: percent(r.yieldOnCostPct),
      origin: "Result",
    },
  ];
}

export function Breakdown({ row, settings }: { row: RankedListing; settings: Settings }) {
  const lines = settings.strategy === "flip" ? flipLines(row, settings) : rentalLines(row, settings);
  return (
    <>
      <table className="mt-5 w-full text-sm">
        <caption className="sr-only">How each figure is calculated</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Origin</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr
              key={line.label}
              className={`border-t border-line ${line.origin === "Result" ? "bg-paper font-semibold" : ""}`}
            >
              <th
                scope="row"
                className={`py-2.5 pr-3 pl-2 text-left ${line.origin === "Result" ? "font-semibold" : "font-normal"}`}
              >
                {line.label}
                <span className="block font-normal text-muted">{line.how}</span>
              </th>
              <td className="hidden py-2.5 pr-3 align-top font-normal text-muted sm:table-cell">
                {line.origin === "Listing" ? "From listing" : line.origin === "Modeled" ? "Our estimate" : ""}
              </td>
              <td className="py-2.5 pr-2 text-right align-top text-base whitespace-nowrap">{line.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-sm text-muted">
        ARV, repairs and rent are the listing&apos;s own estimates.{" "}
        <Link href="/assumptions" className="link">
          Change the modeled rates or see their sources
        </Link>
      </p>
    </>
  );
}
