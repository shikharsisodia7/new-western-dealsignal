"use client";

import { Search, SlidersHorizontal, Target, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { activeFilters, isUnreadable, NO_FILTERS, type Filters, type SortKey } from "@/lib/filters";
import { TERMS } from "@/lib/labels";
import { useDeals } from "./deal-provider";

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-medium text-muted">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

const unique = (values: string[]) => [...new Set(values)].sort();

export function FilterBar({ shown }: { shown: number }) {
  const { listings, filters, setFilters, settings } = useDeals();
  const [showMore, setShowMore] = useState(false);
  const terms = TERMS[settings.strategy];
  const flip = settings.strategy === "flip";
  const chips = activeFilters(filters, settings.strategy);
  const states = unique(listings.map((l) => l.state));

  const set = (change: Partial<Filters>) => setFilters({ ...filters, ...change });
  const numberField = (
    key: "minPrice" | "maxPrice" | "minDollars" | "minReturn" | "maxDays",
    label: string,
    placeholder: string,
  ) => (
    <Labeled label={label}>
      <input
        className="field font-normal"
        inputMode="decimal"
        placeholder={placeholder}
        value={filters[key]}
        aria-invalid={isUnreadable(filters[key])}
        onChange={(e) => set({ [key]: e.target.value })}
      />
      {isUnreadable(filters[key]) && <span className="mt-1 block text-loss">Enter a number</span>}
    </Labeled>
  );
  const select = (key: "place" | "minBeds" | "propertyType" | "status", label: string, options: ReactNode) => (
    <Labeled label={label}>
      <select className="field font-normal" value={filters[key]} onChange={(e) => set({ [key]: e.target.value })}>
        {options}
      </select>
    </Labeled>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
        <div className="col-span-2 md:col-span-1">
          <Labeled label="Search">
            <span className="relative block">
              <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 md:left-2.5" />
              <input
                type="search"
                className="field pl-9 font-normal md:pl-8"
                placeholder="Street, city or ZIP"
                value={filters.search}
                onChange={(e) => set({ search: e.target.value })}
              />
            </span>
          </Labeled>
        </div>
        {select(
          "place",
          "Location",
          <>
            <option value="">Anywhere</option>
            {states.map((state) => (
              <optgroup key={state} label={state}>
                <option value={state}>All of {state}</option>
                {unique(listings.filter((l) => l.state === state).map((l) => `${l.city}, ${l.state}`)).map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </optgroup>
            ))}
          </>,
        )}
        {numberField("maxPrice", "Highest price", "No limit")}
        {select(
          "minBeds",
          "Bedrooms",
          <>
            <option value="">Any</option>
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} or more
              </option>
            ))}
          </>,
        )}
        {numberField("minReturn", `Lowest ${flip ? "ROI" : "yield"} (%)`, "Any")}
      </div>

      {showMore && (
        <div id="more-filters" className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {numberField("minPrice", "Lowest price", "No limit")}
          {select(
            "propertyType",
            "Property type",
            <>
              <option value="">Any</option>
              {unique(listings.map((l) => l.propertyType)).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </>,
          )}
          {select(
            "status",
            "Status",
            <>
              <option value="">Any</option>
              {["New", "Active", "Pending"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </>,
          )}
          {numberField("minDollars", `Lowest ${flip ? "net profit" : "yearly NOI"}`, "Any")}
          {numberField("maxDays", "Most days listed", "No limit")}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          className="button aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-strong"
          aria-pressed={filters.targetOnly}
          onClick={() => set({ targetOnly: !filters.targetOnly })}
        >
          <Target aria-hidden className="size-4" />
          Meets my target
        </button>
        <button
          type="button"
          className="button"
          aria-expanded={showMore}
          aria-controls={showMore ? "more-filters" : undefined}
          onClick={() => setShowMore(!showMore)}
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          {showMore ? "Fewer filters" : "More filters"}
        </button>
        <label className="w-full md:hidden">
          <span className="sr-only">Sort by</span>
          <select className="field" value={filters.sort} onChange={(e) => set({ sort: e.target.value as SortKey })}>
            <option value="rank">Sort by rank</option>
            <option value="return">Sort by {terms.returnName}</option>
            <option value="dollars">Sort by {terms.dollarsName}</option>
            <option value="priceLow">Price, low to high</option>
            <option value="priceHigh">Price, high to low</option>
            <option value="newest">Fewest days listed</option>
            <option value="oldest">Most days listed</option>
          </select>
        </label>
        <p role="status" className="text-muted md:ml-auto">
          Showing {shown} of {listings.length} listings
        </p>
      </div>

      {chips.length > 0 && (
        <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2 text-sm">
          {chips.map(({ key, label }) => (
            <li key={key}>
              <button
                type="button"
                aria-label={`Remove filter: ${label}`}
                onClick={() => set({ [key]: NO_FILTERS[key] })}
                className="flex h-9 items-center gap-1.5 rounded-md bg-sunken px-2.5 transition-colors hover:bg-line md:h-7"
              >
                {label}
                <X aria-hidden className="size-3.5 text-muted" />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="link px-1.5 py-1"
              onClick={() => setFilters({ ...NO_FILTERS, sort: filters.sort })}
            >
              Clear all
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
