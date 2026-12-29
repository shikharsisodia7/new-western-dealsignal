"use client";

import { RotateCcw } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import {
  assumptionsSchema,
  DEFAULT_ASSUMPTIONS,
  INSURANCE_STATES,
  LOCAL_RATE_RANGE,
  TAX_CITIES,
  type Assumptions,
} from "@/lib/finance/assumptions";
import { impactOf } from "@/lib/finance/impact";
import type { Strategy } from "@/lib/settings";
import { ScenarioNotice } from "./controls";
import { percent } from "@/lib/format";
import { useDeals } from "./deal-provider";
import { toneOf } from "./ui";
import { Formulas } from "./formulas";

const SOURCES = {
  buying: {
    name: "Redfin, cash buyers",
    url: "https://www.redfin.com/blog/are-there-closing-costs-if-you-pay-cash-for-a-house/",
  },
  time: {
    name: "ATTOM, Q3 2026",
    url: "https://www.attomdata.com/news/market-trends/flipping/q3-2026-home-flipping-report/",
  },
  utilities: {
    name: "J.D. Power, Q3 2026",
    url: "https://www.jdpower.com/business/news/quarterly-share-of-wallet-tracker-u-s-utilities-october-2026/",
  },
  selling: { name: "Redfin, seller closing costs", url: "https://www.redfin.com/blog/closing-costs-for-sellers" },
  vacancy: { name: "Census, Q2 2026", url: "https://www.census.gov/housing/hvs/files/qtr226/Q226press.pdf" },
  management: { name: "iPropertyManagement", url: "https://ipropertymanagement.com/research/property-management-fees" },
  maintenance: {
    name: "Fannie Mae",
    url: "https://yourhome.fanniemae.com/own/how-build-your-maintenance-and-repair-budget",
  },
  tax: {
    name: "Tax Foundation, 2024 county rates",
    url: "https://taxfoundation.org/data/all/state/property-taxes-by-state-county/",
  },
  insurance: {
    name: "Insurance.com, December 2026",
    url: "https://www.insurance.com/home-and-renters-insurance/home-insurance-basics/average-homeowners-insurance-rates-by-state.aspx",
  },
  landlord: {
    name: "Policygenius",
    url: "https://www.policygenius.com/homeowners-insurance/homeowners-insurance-vs-landlord-insurance",
  },
};

type NumberKey = { [K in keyof Assumptions]: Assumptions[K] extends number ? K : never }[keyof Assumptions];

interface FieldSpec {
  key: NumberKey;
  label: string;
  unit: string;
  /** Size of the test change used to measure this input's effect. */
  step: number;
  stepLabel: string;
  why: string;
  source: { name: string; url: string };
}

const FLIP_FIELDS: FieldSpec[] = [
  {
    key: "buyingPct",
    label: "Buying costs",
    unit: "% of price",
    step: 1,
    stepLabel: "1 point",
    why: "Title, escrow, recording and inspection for a cash purchase. The usual range is 1% to 3%.",
    source: SOURCES.buying,
  },
  {
    key: "holdingMonths",
    label: "Months held",
    unit: "months",
    step: 1,
    stepLabel: "1 month",
    why: "The average flip takes 151 days. Six months leaves some room for delay.",
    source: SOURCES.time,
  },
  {
    key: "carryMonthly",
    label: "Utilities and upkeep while empty",
    unit: "$ a month",
    step: 100,
    stepLabel: "$100",
    why: "An occupied home averages $409 for electricity, gas and water. An empty one uses less, which leaves room for yard care.",
    source: SOURCES.utilities,
  },
  {
    key: "sellingPct",
    label: "Selling costs",
    unit: "% of ARV",
    step: 1,
    stepLabel: "1 point",
    why: "About 6% in agent commissions plus 2% in closing costs, which usually run 1% to 3%.",
    source: SOURCES.selling,
  },
];

const HOLD_FIELDS: FieldSpec[] = [
  {
    key: "vacancyPct",
    label: "Vacancy",
    unit: "% of rent",
    step: 1,
    stepLabel: "1 point",
    why: "7.3% of US rentals are vacant. We add 0.7% for unpaid rent, the rate Invitation Homes reported for 2025.",
    source: SOURCES.vacancy,
  },
  {
    key: "managementPct",
    label: "Property management",
    unit: "% of rent collected",
    step: 1,
    stepLabel: "1 point",
    why: "Most managers charge around 10%. Set it to 0 if you manage it yourself.",
    source: SOURCES.management,
  },
  {
    key: "maintenancePct",
    label: "Maintenance and replacements",
    unit: "% of ARV",
    step: 0.5,
    stepLabel: "half a point",
    why: "Fannie Mae suggests 1% to 4% of value a year. We use the low end because the home has just been renovated.",
    source: SOURCES.maintenance,
  },
];

const UPLIFT_FIELD: FieldSpec = {
  key: "insuranceUpliftPct",
  label: "Extra for investor policies",
  unit: "% on top",
  step: 10,
  stepLabel: "10 points",
  why: "Landlord policies cost about 25% more than homeowner policies. We use the same uplift while the home is empty.",
  source: SOURCES.landlord,
};

interface NumberFieldProps {
  label: string;
  unit: string;
  value: number;
  range: { min: number | null; max: number | null };
  onCommit: (n: number) => void;
  children?: ReactNode;
}

/** Saves only when the visitor leaves the field or presses Enter, so half-typed numbers never count. */
function NumberField({ label, unit, value, range, onCommit, children }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [rejected, setRejected] = useState<string | null>(null);
  const min = range.min ?? 0;
  const max = range.max ?? Number.MAX_SAFE_INTEGER;

  const finish = () => {
    if (draft === null) return;
    const n = Number(draft);
    const accepted = draft.trim() !== "" && n >= min && n <= max;
    if (accepted && n !== value) onCommit(n);
    setRejected(accepted ? null : draft);
    setDraft(null);
  };

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="mt-1 flex items-center gap-2">
        <input
          id={id}
          className="field max-w-24"
          inputMode="decimal"
          value={draft ?? String(value)}
          aria-invalid={rejected !== null}
          aria-describedby={`${id}-help`}
          onChange={(e) => {
            setDraft(e.target.value);
            setRejected(null);
          }}
          onBlur={finish}
          onKeyDown={(e) => e.key === "Enter" && finish()}
        />
        <span className="text-sm text-muted">{unit}</span>
      </div>
      <div id={`${id}-help`} className="mt-1.5 text-sm text-muted">
        {rejected !== null && (
          <p role="alert" className="text-loss">
            Enter a number from {min} to {max}. Still using {value}.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

function SourceLink({ source }: { source: { name: string; url: string } }) {
  return (
    <a className="link" href={source.url} target="_blank" rel="noreferrer">
      {source.name}
    </a>
  );
}

const rangeOf = (key: NumberKey) => {
  const { minValue: min, maxValue: max } = assumptionsSchema.shape[key];
  return { min, max };
};

const points = (n: number) => `${n < 0 ? "lowers" : "raises"} the typical`;

function ImpactText({ strategy, value, stepLabel }: { strategy: Strategy; value: number | null; stepLabel: string }) {
  if (value === null) return null;
  const measure = strategy === "flip" ? "ROI" : "rental yield";
  return (
    <p className="text-ink">
      {Math.abs(value) < 0.005
        ? `Adding ${stepLabel} barely moves the typical ${measure}.`
        : `Adding ${stepLabel} ${points(value)} ${measure} by ${Math.abs(value).toFixed(2)} points.`}
    </p>
  );
}

function Section(props: { id: string; title: string; intro: string; children: ReactNode }) {
  return (
    <section aria-labelledby={props.id} className="panel grid gap-x-10 gap-y-5 p-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <div>
        <h2 id={props.id} className="section-title">
          {props.title}
        </h2>
        <p className="mt-1 text-sm text-muted">{props.intro}</p>
      </div>
      <div>{props.children}</div>
    </section>
  );
}

export function AssumptionsScreen() {
  const { listings, ranked, settings, updateSettings } = useDeals();
  const a = settings.assumptions;
  const changed = JSON.stringify(a) !== JSON.stringify(DEFAULT_ASSUMPTIONS);

  const commit = (next: Assumptions) => updateSettings({ assumptions: next });

  const field = (f: FieldSpec, strategies: Strategy[]) => (
    <NumberField
      key={f.key}
      label={f.label}
      unit={f.unit}
      value={a[f.key]}
      range={rangeOf(f.key)}
      onCommit={(n) => commit({ ...a, [f.key]: n })}
    >
      {strategies.map((s) => (
        <ImpactText
          key={s}
          strategy={s}
          stepLabel={f.stepLabel}
          value={impactOf(listings, settings, s, (x) => ({ ...x, [f.key]: x[f.key] + f.step }))}
        />
      ))}
      <p>
        {f.why} Source: <SourceLink source={f.source} />
      </p>
    </NumberField>
  );

  const target = (key: "targetFlipRoiPct" | "targetYieldPct", label: string, why: string) => (
    <NumberField
      label={label}
      unit="%"
      value={a[key]}
      range={rangeOf(key)}
      onCommit={(n) => commit({ ...a, [key]: n })}
    >
      <p>{why}</p>
    </NumberField>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="page-title">Assumptions</h1>
          <p className="mt-1 max-w-prose text-muted">
            Every modeled number starts here. Change one and all listings are recalculated and ranked again.
          </p>
        </div>
        <button type="button" className="button" disabled={!changed} onClick={() => commit(DEFAULT_ASSUMPTIONS)}>
          <RotateCcw aria-hidden className="size-4" />
          Restore defaults
        </button>
      </div>
      <ScenarioNotice />
      <section
        aria-label="Top three with these assumptions"
        className="night z-10 px-5 py-4 shadow-float md:sticky md:top-4 md:flex md:items-center md:gap-8"
      >
        <p className="mb-2 text-sm text-night-muted md:mb-0 md:w-28">Your top three with these numbers</p>
        <ol className="grid flex-1 gap-x-6 gap-y-1 md:grid-cols-3">
          {ranked
            .filter((r) => r.rank !== null && r.rank <= 3 && r.returnPct !== null)
            .map((r) => (
              <li key={r.listing.id} className="flex items-baseline justify-between gap-3 md:block">
                <span className="text-sm">{r.listing.address}</span>
                <span
                  className={`block text-xl font-semibold tracking-tight ${{ gain: "text-mint", loss: "text-coral", plain: "" }[toneOf(r)]}`}
                >
                  {percent(r.returnPct!)}
                </span>
              </li>
            ))}
        </ol>
      </section>

      <Section
        id="targets"
        title="Your targets"
        intro="What a deal must earn to count as good. These are your preferences."
      >
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          {target(
            "targetFlipRoiPct",
            "Flip ROI you want",
            "Your preference, not a market fact. It sets the most you should pay and which deals pass.",
          )}
          {target(
            "targetYieldPct",
            "Rental yield you want",
            "Your preference, not a market fact. Compare it with what your money could earn elsewhere.",
          )}
        </div>
      </Section>

      <Section id="flip" title="Flip costs" intro="What it costs to buy, hold and sell a renovated home.">
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          {FLIP_FIELDS.map((f) => field(f, f.key === "buyingPct" ? ["flip", "hold"] : ["flip"]))}
        </div>
      </Section>

      <Section id="hold" title="Rental costs" intro="What comes out of the rent each year.">
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">{HOLD_FIELDS.map((f) => field(f, ["hold"]))}</div>
      </Section>

      <Section
        id="local"
        title="Tax and insurance by location"
        intro="Yearly cost as a share of home value. Flips pay it on the purchase price while held. Rentals pay it on the ARV once renovated."
      >
        <h3 className="text-sm font-semibold">Property tax</h3>
        <p className="max-w-prose text-sm text-muted">
          What owner-occupiers pay in each city&apos;s main county. Investors usually pay more because they cannot claim
          homestead exemptions. Source: <SourceLink source={SOURCES.tax} />
        </p>
        <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
          {TAX_CITIES.map((city) => {
            const next = (n: number) => ({ ...a, taxPctByCity: { ...a.taxPctByCity, [city]: n } });
            return (
              <NumberField
                key={city}
                label={city}
                unit="%"
                value={a.taxPctByCity[city]}
                range={LOCAL_RATE_RANGE}
                onCommit={(n) => commit(next(n))}
              />
            );
          })}
        </div>
        <h3 className="mt-6 text-sm font-semibold">Homeowner insurance</h3>
        <p className="max-w-prose text-sm text-muted">
          Average state premium for $300,000 of dwelling cover, divided by $300,000. Source:{" "}
          <SourceLink source={SOURCES.insurance} />
        </p>
        <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
          {INSURANCE_STATES.map((state) => {
            const next = (n: number) => ({ ...a, insurancePctByState: { ...a.insurancePctByState, [state]: n } });
            return (
              <NumberField
                key={state}
                label={state}
                unit="%"
                value={a.insurancePctByState[state]}
                range={LOCAL_RATE_RANGE}
                onCommit={(n) => commit(next(n))}
              />
            );
          })}
        </div>
        <div className="mt-6 max-w-md">{field(UPLIFT_FIELD, ["flip", "hold"])}</div>
      </Section>

      <Formulas />
    </div>
  );
}
