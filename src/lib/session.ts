import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { createSession, findSessionId } from "@/db/queries";

const COOKIE = "dealsignal_session";
const HALF_YEAR = 60 * 60 * 24 * 180;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** The visitor's session, or null if they have not saved anything yet. */
export async function currentSession(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? findSessionId(hash(token)) : null;
}

/**
 * Starts a session on the first write, so page views and bots never create rows.
 * The server always picks the token: an unknown cookie value is replaced, never adopted.
 */
export async function requireSession(): Promise<string> {
  const existing = await currentSession();
  if (existing) return existing;

  const token = randomBytes(32).toString("base64url");
  const id = await createSession(hash(token));
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: HALF_YEAR,
  });
  return id;
}
