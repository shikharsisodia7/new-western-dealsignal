import "server-only";
import { NextResponse } from "next/server";
import { TooManySessions } from "./session";

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Browsers always send Origin on writes, so a missing or foreign one is not our page. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}

/** Runs a write after the origin check. The log gets the error name and database code, never the query or its values. */
export async function handleWrite(request: Request, run: () => Promise<NextResponse>): Promise<NextResponse> {
  if (!isSameOrigin(request)) return fail(403, "Request came from another site.");
  try {
    return await run();
  } catch (error) {
    if (error instanceof TooManySessions) return fail(429, "Too many new visitors from this network. Try again soon.");
    const { name, cause } = error instanceof Error ? error : { name: "unknown error", cause: undefined };
    console.error("write failed", name, (cause as { code?: string } | undefined)?.code ?? "");
    return fail(500, "Could not save. Please try again.");
  }
}
