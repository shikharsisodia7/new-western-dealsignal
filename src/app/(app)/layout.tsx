import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { DealProvider } from "@/components/deal-provider";
import { MobileHeader, MobileTabs, Sidebar } from "@/components/navigation";
import { getListings, getSettings, getShortlist } from "@/db/queries";
import { currentSession } from "@/lib/session";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { SIDEBAR_COOKIE } from "@/lib/sidebar";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const [listings, session, jar] = await Promise.all([getListings(), currentSession(), cookies()]);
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
      <MobileHeader />
      <div className="flex">
        <Sidebar startCollapsed={jar.get(SIDEBAR_COOKIE)?.value === "collapsed"} />
        <div className="min-w-0 flex-1 pb-14 md:pb-0">
          <main id="main" className="mx-auto max-w-[82rem] px-4 pt-6 pb-12 md:px-6 md:pt-8 lg:px-10">
            {children}
          </main>
          <footer className="mx-auto max-w-[82rem] px-4 pb-8 text-xs text-muted md:px-6 lg:px-10">
            All listings are synthetic. Returns are estimates from the assumptions shown, not promises or investment
            advice.
          </footer>
        </div>
      </div>
      <MobileTabs />
    </DealProvider>
  );
}
