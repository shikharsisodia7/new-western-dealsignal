import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="page-title">We could not find that page</h1>
      <p className="mt-2 text-sm text-muted">The listing may have been removed, or the address may be wrong.</p>
      <Link href="/" className="button button-primary mt-6">
        See ranked deals
      </Link>
    </main>
  );
}
