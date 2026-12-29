import type { ReactNode } from "react";
import { DealProvider } from "@/components/deal-provider";
import { SiteHeader } from "@/components/site-header";
import { getListings, getSettings, getShortlist } from "@/db/queries";
import { currentSession } from "@/lib/session";
import { DEFAULT_SETTINGS } from "@/lib/settings";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const [listings, session] = await Promise.all([getListings(), currentSession()]);
  const [settings, shortlist] = session
    ? await Promise.all([getSettings(session), getShortlist(session)])
    : [DEFAULT_SETTINGS, []];

  return (
    <DealProvider
      listings={listings}
      initialSettings={settings}
      initialShortlist={shortlist}
      hasSession={session !== null}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-surface focus:p-3">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-6xl px-4 pt-6 pb-16 md:pt-8">
        {children}
      </main>
      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted">
          All listings are synthetic. Returns are estimates from the assumptions shown, not promises or investment
          advice.
        </p>
      </footer>
    </DealProvider>
  );
}
