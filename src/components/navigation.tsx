"use client";

import { Bookmark, Compass, PanelLeftClose, PanelLeftOpen, SlidersHorizontal, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { rateText } from "@/lib/format";
import { SIDEBAR_COOKIE } from "@/lib/sidebar";
import { useDeals } from "./deal-provider";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  current: boolean;
  count?: number;
}

function useNavItems(): NavItem[] {
  const { shortlist } = useDeals();
  const pathname = usePathname();
  return [
    {
      href: "/",
      label: "Discover deals",
      shortLabel: "Discover",
      icon: Compass,
      current: pathname === "/" || pathname.startsWith("/property"),
    },
    {
      href: "/shortlist",
      label: "Shortlist",
      shortLabel: "Shortlist",
      icon: Bookmark,
      current: pathname === "/shortlist",
      count: shortlist.length,
    },
    {
      href: "/assumptions",
      label: "Assumptions",
      shortLabel: "Assumptions",
      icon: SlidersHorizontal,
      current: pathname === "/assumptions",
    },
  ];
}

const nameOf = (item: NavItem) => (item.count ? `${item.label} (${item.count})` : item.label);

function Mark() {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className="size-7 shrink-0">
      <rect width="32" height="32" rx="8" fill="#5ee6b0" />
      <path d="M7.5 18h4v7h-4zM14 13h4v12h-4zM20.5 7h4v18h-4z" fill="#0d1b2a" />
    </svg>
  );
}

/** A narrow icon rail on tablets. On wider screens the visitor chooses, and a cookie remembers. */
export function Sidebar({ startCollapsed }: { startCollapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const items = useNavItems();
  const { settings } = useDeals();
  const wide = collapsed ? "hidden" : "hidden lg:block";
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;

  const toggle = () => {
    document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? "open" : "collapsed"}; path=/; max-age=31536000; samesite=lax`;
    setCollapsed(!collapsed);
  };

  return (
    <aside
      className={`sticky top-0 hidden h-dvh w-16 shrink-0 flex-col bg-night px-3 py-5 text-white transition-[width] duration-150 md:flex ${collapsed ? "" : "lg:w-60"}`}
    >
      <Link href="/" aria-label="DealSignal home" className="flex h-10 items-center gap-2.5 rounded-md px-1.5">
        <Mark />
        <span className={`text-lg font-semibold tracking-tight ${wide}`}>DealSignal</span>
      </Link>

      <nav aria-label="Main" className="mt-5 flex flex-col gap-1">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-label={nameOf(item)}
            aria-current={item.current ? "page" : undefined}
            title={item.label}
            className="group relative flex h-10 items-center gap-3 rounded-md px-2.5 text-sm font-medium text-night-muted transition-colors hover:bg-night-raised hover:text-white aria-[current=page]:bg-night-raised aria-[current=page]:text-white"
          >
            <item.icon aria-hidden className="size-[1.125rem] shrink-0 group-aria-[current=page]:text-mint" />
            <span className={wide}>{item.label}</span>
            {item.count !== undefined && item.count > 0 && (
              <>
                <span className={`ml-auto rounded-full bg-mint px-2 py-0.5 text-xs font-semibold text-night ${wide}`}>
                  {item.count}
                </span>
                <span
                  className={`absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-mint px-1 text-[0.625rem] font-semibold text-night ${collapsed ? "" : "lg:hidden"}`}
                >
                  {item.count}
                </span>
              </>
            )}
          </Link>
        ))}
      </nav>

      <dl className={`mt-auto mb-3 space-y-2 rounded-lg border border-night-line p-3 text-sm ${wide}`}>
        <div className="flex justify-between">
          <dt className="text-night-muted">Flip target</dt>
          <dd className="font-medium">{rateText(settings.assumptions.targetFlipRoiPct)} ROI</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-night-muted">Rental target</dt>
          <dd className="font-medium">{rateText(settings.assumptions.targetYieldPct)} yield</dd>
        </div>
      </dl>

      <button
        type="button"
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        onClick={toggle}
        className={`${collapsed ? "mt-auto" : ""} hidden h-10 items-center gap-3 rounded-md px-2.5 text-sm text-night-muted transition-colors hover:bg-night-raised hover:text-white lg:flex`}
      >
        <Toggle aria-hidden className="size-[1.125rem] shrink-0" />
        <span className={wide}>Collapse</span>
      </button>
    </aside>
  );
}

export function MobileHeader() {
  return (
    <header className="flex h-14 items-center bg-night px-4 text-white md:hidden">
      <Link href="/" aria-label="DealSignal home" className="flex items-center gap-2.5">
        <Mark />
        <span className="font-semibold tracking-tight">DealSignal</span>
      </Link>
    </header>
  );
}

/** Tabs within thumb reach on phones. */
export function MobileTabs() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {useNavItems().map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-label={nameOf(item)}
          aria-current={item.current ? "page" : undefined}
          className="flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted -outline-offset-2 aria-[current=page]:text-accent"
        >
          <span className="relative">
            <item.icon aria-hidden className="size-5" />
            {item.count !== undefined && item.count > 0 && (
              <span className="absolute -top-1 left-3.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.625rem] font-semibold text-white">
                {item.count}
              </span>
            )}
          </span>
          {item.shortLabel}
        </Link>
      ))}
    </nav>
  );
}
