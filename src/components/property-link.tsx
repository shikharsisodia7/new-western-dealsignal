import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

function Pending({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span aria-busy={pending || undefined} className="transition-opacity delay-100 aria-busy:opacity-50">
      {children}
    </span>
  );
}

/** Opens a property and dims while the page is on its way. */
export function PropertyLink({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  return (
    <Link href={`/property/${id}`} className={className}>
      <Pending>{children}</Pending>
    </Link>
  );
}
