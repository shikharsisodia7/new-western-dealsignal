/** Applies migrations, then loads the synthetic listings. Safe to run any number of times. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getTableColumns, sql } from "drizzle-orm";
import { Client } from "pg";
import raw from "../data/properties.json";
import { withVerifiedTls } from "../src/db/connection";
import { properties } from "../src/db/schema";
import { listingSchema } from "../src/lib/listing-schema";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL. See .env.example.");

  const rows = raw.map((r) => listingSchema.parse(r));
  const client = new Client({ connectionString: withVerifiedTls(url) });
  await client.connect();
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: "drizzle" });

    // Upsert by ID: source values win, and shortlists that point at a listing are kept.
    const set = Object.fromEntries(
      Object.entries(getTableColumns(properties))
        .filter(([key]) => key !== "id")
        .map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]),
    );
    await db.insert(properties).values(rows).onConflictDoUpdate({ target: properties.id, set });
    console.log(`Database ready: ${await db.$count(properties)} listings.`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Database setup failed");
  process.exit(1);
});
