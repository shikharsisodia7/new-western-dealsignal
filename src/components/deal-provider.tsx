"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { rankListings, type RankedListing } from "@/lib/finance/rank";
import { NO_FILTERS, type Filters } from "@/lib/filters";
import { marketContext, type MarketContext } from "@/lib/quality";
import type { Settings } from "@/lib/settings";
import { createWriteQueue } from "@/lib/write-queue";
import type { Listing } from "@/lib/types";

interface DealState {
  listings: Listing[];
  ranked: RankedListing[];
  market: MarketContext;
  settings: Settings;
  updateSettings: (change: Partial<Settings>) => void;
  filters: Filters;
  setFilters: (filters: Filters) => void;
  shortlist: string[];
  toggleSaved: (id: string) => void;
  notice: string | null;
}

const DealContext = createContext<DealState | null>(null);

export function useDeals(): DealState {
  const value = useContext(DealContext);
  if (!value) throw new Error("useDeals must be used inside DealProvider");
  return value;
}

const SETTINGS_DELAY_MS = 400;

/** True if the server accepted the write. Never throws. */
async function send(method: "PUT" | "DELETE", path: string, body?: unknown): Promise<boolean> {
  const request = fetch(path, {
    method,
    // Lets a save finish even if the visitor closes or refreshes the page.
    keepalive: true,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return request.then(
    (response) => response.ok,
    () => false,
  );
}

interface Props {
  listings: Listing[];
  initialSettings: Settings;
  initialShortlist: string[];
  hasSession: boolean;
  children: ReactNode;
}

export function DealProvider({ listings, initialSettings, initialShortlist, hasSession, children }: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [shortlist, setShortlist] = useState(initialShortlist);
  const [filters, setFilters] = useState(NO_FILTERS);
  // One message per kind of write, so a later success never hides an earlier failure.
  const [failures, setFailures] = useState<Record<string, string | null>>({});
  const notice = Object.values(failures).findLast(Boolean) ?? null;
  const report = useCallback(
    (key: string, message: string | null) => setFailures((f) => ({ ...f, [key]: message })),
    [],
  );

  const [enqueue] = useState(() => createWriteQueue(hasSession));

  const pending = useRef<Settings | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flushSettings = useCallback(() => {
    clearTimeout(timer.current);
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    enqueue("settings", async () => {
      const ok = await send("PUT", "/api/settings", next);
      // Kept so the next change, or leaving the page, tries again.
      if (!ok) pending.current ??= next;
      report("settings", ok ? null : "Your settings apply now but could not be saved. They may reset on refresh.");
      return ok;
    });
  }, [enqueue, report]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flushSettings();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flushSettings]);

  const updateSettings = useCallback(
    (change: Partial<Settings>) => {
      const next = { ...(pending.current ?? settings), ...change };
      setSettings(next);
      pending.current = next;
      clearTimeout(timer.current);
      timer.current = setTimeout(flushSettings, SETTINGS_DELAY_MS);
    },
    [settings, flushSettings],
  );

  // What the server last confirmed, and each listing's newest click. Only the newest may undo itself.
  const confirmed = useRef(new Set(initialShortlist));
  const newest = useRef(new Map<string, symbol>());

  const toggleSaved = useCallback(
    (id: string) => {
      const saving = !shortlist.includes(id);
      const apply = (add: boolean) =>
        setShortlist((list) => (add ? [id, ...list.filter((x) => x !== id)] : list.filter((x) => x !== id)));
      apply(saving);
      const click = Symbol(id);
      newest.current.set(id, click);
      enqueue(id, async () => {
        const ok = await send(saving ? "PUT" : "DELETE", `/api/shortlist/${encodeURIComponent(id)}`);
        if (ok && saving) confirmed.current.add(id);
        if (ok && !saving) confirmed.current.delete(id);
        if (newest.current.get(id) !== click) return ok;
        if (!ok) apply(confirmed.current.has(id));
        report(id, ok ? null : `Could not ${saving ? "save" : "remove"} that listing. Please try again.`);
        return ok;
      });
    },
    [shortlist, enqueue, report],
  );

  const ranked = useMemo(() => rankListings(listings, settings), [listings, settings]);
  const market = useMemo(() => marketContext(listings), [listings]);

  const value = useMemo(
    () => ({ listings, ranked, market, settings, updateSettings, filters, setFilters, shortlist, toggleSaved, notice }),
    [listings, ranked, market, settings, updateSettings, filters, shortlist, toggleSaved, notice],
  );

  return (
    <DealContext value={value}>
      {children}
      <div role="status" className="fixed inset-x-4 bottom-18 z-30 md:bottom-4 mx-auto max-w-md empty:hidden">
        {notice && <p className="rounded-md bg-ink px-4 py-3 text-sm text-white shadow-lg">{notice}</p>}
      </div>
    </DealContext>
  );
}
