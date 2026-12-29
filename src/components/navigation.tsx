"use client";

import { Bookmark, Compass, PanelLeftClose, PanelLeftOpen, SlidersHorizontal, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
      <rect width="32" height="32" rx="7" fill="#0b6b4f" />
      <path d="M8 21h7v3.5H8zM8 14.25h11v3.5H8z" fill="#8fcdb7" />
      <path d="M8 7.5h16V11H8z" fill="#fff" />
    </svg>
  );
}

/** A narrow icon rail on tablets. On wider screens the visitor chooses, and a cookie remembers. */
export function Sidebar({ startCollapsed }: { startCollapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const items = useNavItems();
  const wide = collapsed ? "hidden" : "hidden lg:block";
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;

  const toggle = () => {
    document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? "open" : "collapsed"}; path=/; max-age=31536000; samesite=lax`;
    setCollapsed(!collapsed);
  };

  return (
    <aside
      className={`sticky top-0 hidden h-dvh w-16 shrink-0 flex-col border-r border-line px-3 py-4 transition-[width] duration-150 md:flex ${collapsed ? "" : "lg:w-56"}`}
    >
      <Link href="/" aria-label="DealSignal home" className="flex h-10 items-center gap-2.5 rounded-md px-1.5">
        <Mark />
        <span className={`text-base font-semibold tracking-tight ${wide}`}>DealSignal</span>
      </Link>

      <nav aria-label="Main" className="mt-5 flex flex-col gap-1">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-label={nameOf(item)}
            aria-current={item.current ? "page" : undefined}
            title={item.label}
            className="group relative flex h-10 items-center gap-3 rounded-md px-2.5 text-sm font-medium text-muted transition-colors hover:bg-sunken hover:text-ink aria-[current=page]:bg-sunken aria-[current=page]:text-ink"
          >
            <item.icon aria-hidden className="size-[1.125rem] shrink-0 group-aria-[current=page]:text-accent" />
            <span className={wide}>{item.label}</span>
            {item.count !== undefined && item.count > 0 && (
              <>
                <span className={`ml-auto text-xs ${wide}`}>{item.count}</span>
                <span
                  className={`absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.625rem] font-semibold text-white ${collapsed ? "" : "lg:hidden"}`}
                >
                  {item.count}
                </span>
              </>
            )}
          </Link>
        ))}
      </nav>

      <button
        type="button"
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        onClick={toggle}
        className="mt-auto hidden h-10 items-center gap-3 rounded-md px-2.5 text-sm text-muted transition-colors hover:bg-sunken hover:text-ink lg:flex"
      >
        <Toggle aria-hidden className="size-[1.125rem] shrink-0" />
        <span className={wide}>Collapse</span>
      </button>
    </aside>
  );
}

export function MobileHeader() {
  return (
    <header className="flex h-14 items-center border-b border-line px-4 md:hidden">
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
