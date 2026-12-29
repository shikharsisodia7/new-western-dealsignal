"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDeals } from "./deal-provider";

export function SiteHeader() {
  const { shortlist } = useDeals();
  const pathname = usePathname();
  const links = [
    { href: "/", label: "Deals", current: pathname === "/" || pathname.startsWith("/property") },
    { href: "/shortlist", label: "Shortlist", current: pathname === "/shortlist", count: shortlist.length },
    { href: "/assumptions", label: "Assumptions", current: pathname === "/assumptions" },
  ];
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 px-4">
        <Link href="/" className="pt-3 text-lg sm:pb-3 font-semibold tracking-tight focus-visible:outline-white">
          DealSignal
        </Link>
        <nav aria-label="Main" className="-mx-3 flex w-full sm:w-auto">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.current ? "page" : undefined}
              className="border-b-3 border-transparent px-3 pt-3.5 pb-2.5 text-sm text-[#d3deea] hover:text-white focus-visible:outline-white aria-[current=page]:border-white aria-[current=page]:font-medium aria-[current=page]:text-white"
            >
              {l.label}
              {l.count !== undefined && l.count > 0 && <span> ({l.count})</span>}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
