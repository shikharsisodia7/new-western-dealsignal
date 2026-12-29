import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";

// A stand-in for the browser's cookie jar. Everything else, including Postgres, is real.
const jar = new Map<string, string>();
const cookieOptions = new Map<string, Record<string, unknown>>();
let address = "192.0.2.1";
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": address }),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string, options: Record<string, unknown>) => {
      jar.set(name, value);
      cookieOptions.set(name, options);
    },
  }),
}));

const { db } = await import("@/db/client");
const { shortlistItems, sessions, properties } = await import("@/db/schema");
const queries = await import("@/db/queries");
const { currentSession, MAX_NEW_SESSIONS } = await import("@/lib/session");
const shortlist = await import("@/app/api/shortlist/[id]/route");
const settingsRoute = await import("@/app/api/settings/route");
const { DEFAULT_SETTINGS } = await import("@/lib/settings");

// These tests delete every session, so they must never reach a hosted database.
const host = new URL(process.env.DATABASE_URL ?? "postgres://unset").hostname;
if (!["localhost", "127.0.0.1"].includes(host)) throw new Error("Integration tests only run against a local database.");

const COOKIE = "dealsignal_session";
const HOST = "app.test";

function request(method: string, body?: string, origin: string | null = `https://${HOST}`) {
  const headers = new Headers({ host: HOST });
  if (origin) headers.set("origin", origin);
  return new Request(`https://${HOST}/api`, { method, headers, body });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const save = (id: string, origin?: string | null) => shortlist.PUT(request("PUT", undefined, origin), context(id));
const remove = (id: string) => shortlist.DELETE(request("DELETE"), context(id));
const putSettings = (body: string) => settingsRoute.PUT(request("PUT", body));

async function savedIds() {
  const session = await currentSession();
  return session ? queries.getShortlist(session) : [];
}

beforeEach(async () => {
  jar.clear();
  await db().delete(sessions);
});
afterAll(async () => {
  await db().delete(sessions);
  await db().$client.end();
});

describe("seed", () => {
  it("loads all 30 listings with the source values intact", async () => {
    const { listings } = await import("../unit/fixtures");
    expect(await queries.getListings()).toEqual(listings);
  });
  it("the database refuses an unknown status", async () => {
    const bad = db()
      .update(properties)
      .set({ status: "Sold" })
      .where(sql`id = 'P001'`);
    await expect(bad).rejects.toThrow();
  });
});

describe("shortlist", () => {
  it("saves, survives a new page load, and removes", async () => {
    expect((await save("P021")).status).toBe(204);
    expect((await save("P023")).status).toBe(204);
    expect((await savedIds()).sort()).toEqual(["P021", "P023"]);
    expect((await remove("P021")).status).toBe(204);
    expect(await savedIds()).toEqual(["P023"]);
  });
  it("saving twice keeps one row", async () => {
    await save("P021");
    await save("P021");
    expect(await db().$count(shortlistItems)).toBe(1);
  });
  it("rejects a listing that does not exist, including SQL in the ID", async () => {
    expect((await save("P999")).status).toBe(404);
    expect((await save("P021'; drop table sessions; --")).status).toBe(404);
    expect(await db().$count(sessions)).toBe(0);
  });
  it("removing without a session creates nothing", async () => {
    expect((await remove("P021")).status).toBe(204);
    expect(await db().$count(sessions)).toBe(0);
  });
});

describe("visitors are isolated", () => {
  it("one visitor cannot see or remove another's saves", async () => {
    await save("P021");
    const alice = jar.get(COOKIE)!;
    jar.clear();
    await save("P004");
    expect(await savedIds()).toEqual(["P004"]);
    await remove("P021");
    jar.set(COOKIE, alice);
    expect(await savedIds()).toEqual(["P021"]);
  });
  it("a made-up cookie is replaced, not adopted", async () => {
    jar.set(COOKIE, "attacker-chosen");
    expect(await currentSession()).toBeNull();
    await save("P021");
    expect(jar.get(COOKIE)).not.toBe("attacker-chosen");
  });
  it("the database holds a hash, never the cookie value", async () => {
    await save("P021");
    const [row] = await db().select().from(sessions);
    expect(row.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(jar.get(COOKIE)!);
  });
  it("the cookie is unreadable to scripts and not sent on cross-site posts", async () => {
    await save("P021");
    expect(cookieOptions.get(COOKIE)).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    expect(jar.get(COOKIE)!.length).toBeGreaterThanOrEqual(43);
  });
});

describe("requests from elsewhere are refused", () => {
  it.each([
    ["another site", "https://evil.test"],
    ["no origin", null],
    ["a malformed origin", "null"],
  ])("%s", async (_n, origin) => {
    expect((await save("P021", origin)).status).toBe(403);
    expect(await db().$count(sessions)).toBe(0);
  });
});

describe("settings", () => {
  it("round-trips valid settings", async () => {
    const next = { ...DEFAULT_SETTINGS, strategy: "hold" as const };
    expect((await putSettings(JSON.stringify(next))).status).toBe(204);
    expect(await queries.getSettings((await currentSession())!)).toEqual(next);
  });
  it.each([
    ["not JSON", "{", 400],
    ["wrong shape", "[]", 400],
    [
      "out of range",
      JSON.stringify({ ...DEFAULT_SETTINGS, assumptions: { ...DEFAULT_SETTINGS.assumptions, vacancyPct: 900 } }),
      400,
    ],
    ["oversized", `"${"x".repeat(5000)}"`, 413],
  ])("rejects %s without creating a session", async (_n, body, status) => {
    expect((await putSettings(body)).status).toBe(status);
    expect(await db().$count(sessions)).toBe(0);
  });
  it("corrupt stored settings fall back to defaults", async () => {
    await save("P021");
    await db().execute(sql`update sessions set settings = '{"strategy":"old"}'`);
    expect(await queries.getSettings((await currentSession())!)).toEqual(DEFAULT_SETTINGS);
  });
});

describe("a script cannot create sessions without end", () => {
  it("refuses new sessions past the limit, but keeps serving existing visitors and other addresses", async () => {
    address = "198.51.100.7";
    await save("P021");
    const existing = jar.get(COOKIE)!;
    for (let i = 1; i < MAX_NEW_SESSIONS; i++) {
      jar.clear();
      expect((await save("P021")).status).toBe(204);
    }
    jar.clear();
    expect((await save("P021")).status).toBe(429);
    expect(await db().$count(sessions)).toBe(MAX_NEW_SESSIONS);

    jar.set(COOKIE, existing);
    expect((await save("P023")).status).toBe(204);
    jar.clear();
    address = "198.51.100.8";
    expect((await save("P021")).status).toBe(204);
  });
});

it("removing a listing with an impossible ID does nothing", async () => {
  await save("P021");
  expect((await remove("\0")).status).toBe(204);
  expect(await queries.getShortlist((await currentSession())!)).toEqual(["P021"]);
});
