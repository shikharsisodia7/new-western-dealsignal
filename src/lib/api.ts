import "server-only";
import { NextResponse } from "next/server";

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Browsers always send Origin on writes, so a missing or foreign one is not our page. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}

/** Runs a write after the origin check. Details of a failure go to the server log only. */
export async function handleWrite(request: Request, run: () => Promise<NextResponse>): Promise<NextResponse> {
  if (!isSameOrigin(request)) return fail(403, "Request came from another site.");
  try {
    return await run();
  } catch (error) {
    console.error("write failed", error instanceof Error ? error.name : "unknown error");
    return fail(500, "Could not save. Please try again.");
  }
}
