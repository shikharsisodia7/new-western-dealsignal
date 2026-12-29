import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, numeric, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Settings } from "@/lib/settings";

const money = (name: string) => numeric(name, { precision: 12, scale: 2, mode: "number" });

export const properties = pgTable(
  "properties",
  {
    id: text("id").primaryKey(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull(),
    zip: text("zip").notNull(),
    propertyType: text("property_type").notNull(),
    beds: integer("beds"),
    baths: numeric("baths", { precision: 3, scale: 1, mode: "number" }),
    sqft: integer("sqft"),
    yearBuilt: integer("year_built"),
    lotSqft: integer("lot_sqft"),
    listPrice: money("list_price"),
    arvEstimate: money("arv_estimate"),
    repairEstimate: money("repair_estimate"),
    rentEstimateMonthly: money("rent_estimate_monthly"),
    daysListed: integer("days_listed"),
    status: text("status").notNull(),
    source: text("source").notNull(),
  },
  (t) => [
    check("properties_status_known", sql`${t.status} in ('New', 'Active', 'Pending')`),
    check("properties_state_code", sql`${t.state} ~ '^[A-Z]{2}$'`),
    check("properties_zip_format", sql`${t.zip} ~ '^[0-9]{5}$'`),
  ],
);

/** One row per anonymous visitor who has saved something. Only a hash of the cookie is stored. */
export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  settings: jsonb("settings").$type<Settings>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shortlistItems = pgTable(
  "shortlist_items",
  {
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    savedAt: timestamp("saved_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.propertyId] }), index("shortlist_items_property_idx").on(t.propertyId)],
);
