"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { rankListings, type RankedListing } from "@/lib/finance/rank";
import { NO_FILTERS, type Filters } from "@/lib/filters";
import { marketContext, type MarketContext } from "@/lib/quality";
import type { Settings } from "@/lib/settings";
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

async function send(method: "PUT" | "DELETE", path: string, body?: unknown) {
  const response = await fetch(path, {
    method,
    // Lets a save finish even if the visitor closes or refreshes the page.
    keepalive: true,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Save failed with ${response.status}`);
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
  const [notice, setNotice] = useState<string | null>(null);

  // A new visitor's first write creates their session, so later writes wait for it.
  // After that, only writes to the same thing wait for each other, which keeps quick
  // save-then-remove clicks in order without holding up anything else.
  const sessionReady = useRef<Promise<void> | null>(hasSession ? Promise.resolve() : null);
  const lastWrite = useRef(new Map<string, Promise<void>>());
  const enqueue = useCallback((key: string, task: () => Promise<void>) => {
    const before = Promise.all([sessionReady.current, lastWrite.current.get(key)]);
    const done = before.then(task);
    sessionReady.current ??= done;
    lastWrite.current.set(key, done);
  }, []);

  const pending = useRef<Settings | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flushSettings = useCallback(() => {
    clearTimeout(timer.current);
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    enqueue("settings", () =>
      send("PUT", "/api/settings", next).then(
        () => setNotice(null),
        () => setNotice("Your settings apply now but could not be saved. They may reset on refresh."),
      ),
    );
  }, [enqueue]);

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

  const toggleSaved = useCallback(
    (id: string) => {
      const saving = !shortlist.includes(id);
      const apply = (add: boolean) =>
        setShortlist((list) => (add ? [id, ...list.filter((x) => x !== id)] : list.filter((x) => x !== id)));
      apply(saving);
      enqueue(id, () =>
        send(saving ? "PUT" : "DELETE", `/api/shortlist/${encodeURIComponent(id)}`).then(
          () => setNotice(null),
          () => {
            apply(!saving);
            setNotice(
              saving
                ? "Could not save that listing. Please try again."
                : "Could not remove that listing. Please try again.",
            );
          },
        ),
      );
    },
    [shortlist, enqueue],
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
      <div role="status" className="fixed inset-x-4 bottom-4 z-20 mx-auto max-w-md empty:hidden">
        {notice && <p className="rounded bg-ink px-4 py-3 text-sm text-white shadow-lg">{notice}</p>}
      </div>
    </DealContext>
  );
}
