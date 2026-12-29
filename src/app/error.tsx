"use client";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-24">
      <h1 className="text-2xl font-semibold">The listings did not load</h1>
      <p className="mt-2 text-muted">
        The database may be waking up or unreachable. Your shortlist is stored and has not changed.
      </p>
      <button type="button" className="button button-primary mt-6" onClick={() => retry()}>
        Try again
      </button>
    </main>
  );
}
