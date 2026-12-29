"use client";

import type { ReactNode } from "react";
import { countActive, isUnreadable, NO_FILTERS, type Filters, type SortKey } from "@/lib/filters";
import { TERMS } from "@/lib/labels";
import { useDeals } from "./deal-provider";

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{label}</span>
      {children}
    </label>
  );
}

const unique = (values: string[]) => [...new Set(values)].sort();

export function FilterBar({ shown }: { shown: number }) {
  const { listings, filters, setFilters, settings } = useDeals();
  const terms = TERMS[settings.strategy];
  const active = countActive(filters);
  const states = unique(listings.map((l) => l.state));

  const set = (change: Partial<Filters>) => setFilters({ ...filters, ...change });
  const numberField = (
    key: "minPrice" | "maxPrice" | "minDollars" | "minReturn" | "maxDays",
    label: string,
    placeholder: string,
  ) => (
    <Labeled label={label}>
      <input
        className="field"
        inputMode="decimal"
        placeholder={placeholder}
        value={filters[key]}
        aria-invalid={isUnreadable(filters[key])}
        onChange={(e) => set({ [key]: e.target.value })}
      />
      {isUnreadable(filters[key]) && <span className="mt-1 block text-loss">Enter a number</span>}
    </Labeled>
  );

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Labeled label="Location">
          <select className="field" value={filters.place} onChange={(e) => set({ place: e.target.value })}>
            <option value="">Anywhere</option>
            {states.map((state) => (
              <optgroup key={state} label={state}>
                <option value={state}>All of {state}</option>
                {unique(listings.filter((l) => l.state === state).map((l) => `${l.city}, ${l.state}`)).map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Labeled>
        {numberField("maxPrice", "Highest price", "No limit")}
        <Labeled label="Bedrooms">
          <select className="field" value={filters.minBeds} onChange={(e) => set({ minBeds: e.target.value })}>
            <option value="">Any</option>
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} or more
              </option>
            ))}
          </select>
        </Labeled>
        {numberField("minReturn", `Lowest ${settings.strategy === "flip" ? "ROI" : "yield"} (%)`, "Any")}
        <div className="col-span-2 md:col-span-1">
          <Labeled label="Sort by">
            <select className="field" value={filters.sort} onChange={(e) => set({ sort: e.target.value as SortKey })}>
              <option value="rank">Rank</option>
              <option value="return">{terms.returnName}</option>
              <option value="dollars">{terms.dollarsName}</option>
              <option value="priceLow">Price, low to high</option>
              <option value="priceHigh">Price, high to low</option>
              <option value="newest">Fewest days listed</option>
              <option value="oldest">Most days listed</option>
            </select>
          </Labeled>
        </div>
      </div>

      <details className="mt-3">
        <summary className="w-fit py-2 text-sm font-medium">More filters</summary>
        <div className="mt-1 grid grid-cols-2 gap-3 md:grid-cols-5">
          {numberField("minPrice", "Lowest price", "No limit")}
          <Labeled label="Property type">
            <select
              className="field"
              value={filters.propertyType}
              onChange={(e) => set({ propertyType: e.target.value })}
            >
              <option value="">Any</option>
              {unique(listings.map((l) => l.propertyType)).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Status">
            <select className="field" value={filters.status} onChange={(e) => set({ status: e.target.value })}>
              <option value="">Any</option>
              {["New", "Active", "Pending"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Labeled>
          {numberField("minDollars", `Lowest ${settings.strategy === "flip" ? "net profit" : "yearly NOI"}`, "Any")}
          {numberField("maxDays", "Most days listed", "No limit")}
          <label className="col-span-2 flex min-h-11 items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-navy"
              checked={filters.targetOnly}
              onChange={(e) => set({ targetOnly: e.target.checked })}
            />
            Only deals that meet my target
          </label>
        </div>
      </details>

      <div className="mt-2 flex min-h-8 items-center gap-4 text-sm">
        <p role="status">
          Showing {shown} of {listings.length} listings
        </p>
        {active > 0 && (
          <button
            type="button"
            className="link min-h-6"
            onClick={() => setFilters({ ...NO_FILTERS, sort: filters.sort })}
          >
            Clear {active === 1 ? "filter" : `${active} filters`}
          </button>
        )}
      </div>
    </div>
  );
}
