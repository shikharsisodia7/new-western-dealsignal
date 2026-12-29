import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { readEnv } from "@/env";
import { withVerifiedTls } from "./connection";
import * as schema from "./schema";

function connect() {
  const pool = new Pool({
    connectionString: withVerifiedTls(readEnv().DATABASE_URL),
    max: 5,
    idleTimeoutMillis: 5_000,
  });
  // Lets Vercel close idle connections before it suspends the function.
  attachDatabasePool(pool);
  return drizzle(pool, { schema });
}

let instance: ReturnType<typeof connect> | undefined;

/** Connects on first use, so `next build` does not need a database. */
export function db() {
  instance ??= connect();
  return instance;
}
