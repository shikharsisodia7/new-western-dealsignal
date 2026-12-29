import Link from "next/link";
import { money, percent, rateText } from "@/lib/format";
import type { RankedListing } from "@/lib/finance/rank";
import { locationRates } from "@/lib/finance/inputs";
import type { Settings } from "@/lib/settings";
import { place, waterfall, type Step } from "@/lib/waterfall";

type Origin = "Listing" | "Modeled" | "Result";
interface Line {
  /** Matches a bar in the waterfall. Lines without one explain the return itself. */
  step?: string;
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
      step: "arv",
      label: "After-repair value (ARV)",
      how: s.scenario.arvPct
        ? `Listing estimate, ${percent(s.scenario.arvPct, 0)} change in this scenario`
        : "Listing estimate",
      amount: money(f.arv),
      origin: "Listing",
    },
    {
      step: "price",
      label: "Purchase price",
      how: "Asking price, paid in cash",
      amount: money(-f.purchasePrice),
      origin: "Listing",
    },
    {
      step: "repairs",
      label: "Repairs",
      how: s.scenario.repairPct
        ? `Listing estimate, ${percent(s.scenario.repairPct, 0)} change in this scenario`
        : "Listing estimate",
      amount: money(-f.repairs),
      origin: "Listing",
    },
    {
      step: "spread",
      label: "Gross spread",
      how: "ARV less price less repairs",
      amount: money(f.grossSpread),
      origin: "Result",
    },
    {
      step: "buying",
      label: "Buying costs",
      how: `${a.buyingPct}% of price`,
      amount: money(-f.buyingCosts),
      origin: "Modeled",
    },
    {
      step: "holding",
      label: "Holding costs",
      how: `${a.holdingMonths} months of tax and insurance (${carryRate} of price a year) plus ${money(a.carryMonthly)} a month`,
      amount: money(-f.holdingCosts),
      origin: "Modeled",
    },
    {
      step: "selling",
      label: "Selling costs",
      how: `${a.sellingPct}% of ARV`,
      amount: money(-f.sellingCosts),
      origin: "Modeled",
    },
    {
      step: "profit",
      label: "Net profit",
      how: "Gross spread less all three costs",
      amount: money(f.netProfit),
      origin: "Result",
    },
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
      step: "rent",
      label: "Scheduled rent",
      how: `${money(r.monthlyRent)} a month for 12 months${s.scenario.rentPct ? `, after a ${percent(s.scenario.rentPct, 0)} change in this scenario` : ""}`,
      amount: money(r.scheduledRent),
      origin: "Listing",
    },
    {
      step: "vacancy",
      label: "Vacancy",
      how: `${rateText(a.vacancyPct + s.scenario.vacancyPts)} of rent`,
      amount: money(-r.vacancyLoss),
      origin: "Modeled",
    },
    {
      step: "effective",
      label: "Effective rent",
      how: "Scheduled rent less vacancy",
      amount: money(r.effectiveRent),
      origin: "Result",
    },
    {
      label: "After-repair value (ARV)",
      how: "Listing estimate. Tax, insurance and maintenance are based on it",
      amount: money(listing.arvEstimate ?? 0),
      origin: "Listing",
    },
    {
      step: "management",
      label: "Management",
      how: `${a.managementPct}% of effective rent`,
      amount: money(-r.management),
      origin: "Modeled",
    },
    {
      step: "tax",
      label: "Property tax",
      how: `${percent(rates.tax * 100, 2)} of ARV, the rate for ${listing.city}`,
      amount: money(-r.propertyTax),
      origin: "Modeled",
    },
    {
      step: "insurance",
      label: "Insurance",
      how: `${percent(rates.insurance * 100, 2)} of ARV, the rate for ${listing.state} plus ${a.insuranceUpliftPct}% for landlords`,
      amount: money(-r.insurance),
      origin: "Modeled",
    },
    {
      step: "maintenance",
      label: "Maintenance and replacements",
      how: `${a.maintenancePct}% of ARV`,
      amount: money(-r.maintenance),
      origin: "Modeled",
    },
    {
      step: "noi",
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

const BAR: Record<Step["kind"], string> = {
  income: "bg-bar-price",
  cost: "bg-bar-costs",
  subtotal: "bg-bar-repairs",
  result: "bg-bar-gain",
};

function Bar({ step, steps }: { step: Step; steps: Step[] }) {
  const { left, width } = place(step, steps);
  const color = step.to < 0 && step.kind === "result" ? "bg-loss" : BAR[step.kind];
  return (
    <span aria-hidden className="relative block h-2.5">
      <span
        className={`absolute inset-y-0 min-w-0.5 rounded-xs transition-[left,width] duration-200 ${color}`}
        style={{ left: `${left}%`, width: `${width}%` }}
      />
    </span>
  );
}

const ORIGINS: Record<Origin, string> = { Listing: "From listing", Modeled: "Our estimate", Result: "Calculated" };

/** Every line of the calculation, with a bar showing how costs step income down to the result. */
export function Breakdown({ row, settings }: { row: RankedListing; settings: Settings }) {
  const flip = settings.strategy === "flip";
  const lines = flip ? flipLines(row, settings) : rentalLines(row, settings);
  const steps = waterfall(row, settings.strategy);
  const groups = [
    { title: flip ? "From resale value to profit" : "From yearly rent to income", lines: lines.filter((l) => l.step) },
    { title: "How the return is calculated", lines: lines.filter((l) => !l.step) },
  ];
  return (
    <>
      <table className="w-full text-sm">
        <caption className="sr-only">How each figure is calculated</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Share</th>
            <th scope="col">Origin</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.title}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={4}
                className="border-b border-line bg-paper px-5 py-2 text-left font-medium text-muted"
              >
                {group.title}
              </th>
            </tr>
            {group.lines.map((line) => {
              const step = steps.find((s) => s.id === line.step);
              const weight = line.origin === "Result" ? "font-semibold" : "font-normal";
              return (
                <tr key={line.label} className="border-b border-line last:border-0">
                  <th scope="row" className={`w-full py-2.5 pr-3 pl-5 text-left md:w-[46%] ${weight}`}>
                    {line.label}
                    <span className="block font-normal text-muted">{line.how}</span>
                    {step && (
                      <span className="mt-2 block md:hidden">
                        <Bar step={step} steps={steps} />
                      </span>
                    )}
                  </th>
                  <td className="hidden w-[28%] md:table-cell">{step && <Bar step={step} steps={steps} />}</td>
                  <td className="hidden px-3 whitespace-nowrap text-muted sm:table-cell">{ORIGINS[line.origin]}</td>
                  <td
                    className={`py-2.5 pr-5 text-right align-top whitespace-nowrap md:align-middle ${weight} ${line.origin === "Result" && line.amount.startsWith("\u2212") ? "text-loss" : ""}`}
                  >
                    {line.amount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
      <p className="border-t border-line px-5 py-3 text-sm text-muted">
        ARV, repairs and rent are the listing&apos;s own estimates.{" "}
        <Link href="/assumptions" className="link">
          Change the modeled rates or see their sources
        </Link>
      </p>
    </>
  );
}
