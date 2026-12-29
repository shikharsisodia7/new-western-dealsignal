import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { parseSettings, type Settings } from "@/lib/settings";
import type { Listing } from "@/lib/types";
import { db } from "./client";
import { properties, sessions, shortlistItems } from "./schema";

export async function getListings(): Promise<Listing[]> {
  return db().select().from(properties).orderBy(asc(properties.id));
}

/** IDs arrive in URLs. Odd text, including bytes Postgres rejects, never reaches a query. */
const isListingId = (id: string) => /^[\w-]{1,40}$/.test(id);

export async function listingExists(id: string): Promise<boolean> {
  if (!isListingId(id)) return false;
  const rows = await db().select({ id: properties.id }).from(properties).where(eq(properties.id, id)).limit(1);
  return rows.length > 0;
}

export async function findSessionId(tokenHash: string): Promise<string | null> {
  const rows = await db().select({ id: sessions.id }).from(sessions).where(eq(sessions.tokenHash, tokenHash)).limit(1);
  return rows[0]?.id ?? null;
}

export async function createSession(tokenHash: string): Promise<string> {
  const [row] = await db().insert(sessions).values({ tokenHash }).returning({ id: sessions.id });
  return row.id;
}

export async function getSettings(sessionId: string): Promise<Settings> {
  const rows = await db().select({ settings: sessions.settings }).from(sessions).where(eq(sessions.id, sessionId));
  return parseSettings(rows[0]?.settings);
}

export async function saveSettings(sessionId: string, settings: Settings): Promise<void> {
  await db().update(sessions).set({ settings }).where(eq(sessions.id, sessionId));
}

export async function getShortlist(sessionId: string): Promise<string[]> {
  const rows = await db()
    .select({ id: shortlistItems.propertyId })
    .from(shortlistItems)
    .where(eq(shortlistItems.sessionId, sessionId))
    .orderBy(desc(shortlistItems.savedAt));
  return rows.map((r) => r.id);
}

export async function addToShortlist(sessionId: string, propertyId: string): Promise<void> {
  await db().insert(shortlistItems).values({ sessionId, propertyId }).onConflictDoNothing();
}

export async function removeFromShortlist(sessionId: string, propertyId: string): Promise<void> {
  if (!isListingId(propertyId)) return;
  await db()
    .delete(shortlistItems)
    .where(and(eq(shortlistItems.sessionId, sessionId), eq(shortlistItems.propertyId, propertyId)));
}
