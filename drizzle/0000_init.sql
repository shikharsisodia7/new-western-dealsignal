CREATE TABLE "properties" (
	"id" text PRIMARY KEY NOT NULL,
	"address" text NOT NULL,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"zip" text NOT NULL,
	"property_type" text NOT NULL,
	"beds" integer,
	"baths" numeric(3, 1),
	"sqft" integer,
	"year_built" integer,
	"lot_sqft" integer,
	"list_price" numeric(12, 2),
	"arv_estimate" numeric(12, 2),
	"repair_estimate" numeric(12, 2),
	"rent_estimate_monthly" numeric(12, 2),
	"days_listed" integer,
	"status" text NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "properties_status_known" CHECK ("properties"."status" in ('New', 'Active', 'Pending')),
	CONSTRAINT "properties_state_code" CHECK ("properties"."state" ~ '^[A-Z]{2}$'),
	CONSTRAINT "properties_zip_format" CHECK ("properties"."zip" ~ '^[0-9]{5}$')
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"settings" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "shortlist_items" (
	"session_id" uuid NOT NULL,
	"property_id" text NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shortlist_items_session_id_property_id_pk" PRIMARY KEY("session_id","property_id")
);
--> statement-breakpoint
ALTER TABLE "shortlist_items" ADD CONSTRAINT "shortlist_items_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shortlist_items" ADD CONSTRAINT "shortlist_items_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shortlist_items_property_idx" ON "shortlist_items" USING btree ("property_id");