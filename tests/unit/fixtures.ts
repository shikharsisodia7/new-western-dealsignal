import type { Listing } from "@/lib/types";
import raw from "../../data/properties.json";
import { listingSchema } from "@/lib/listing-schema";

export const listings: Listing[] = raw.map((row) => listingSchema.parse(row));

export function byId(id: string): Listing {
  const found = listings.find((l) => l.id === id);
  if (!found) throw new Error(`No fixture ${id}`);
  return found;
}

export function listing(overrides: Partial<Listing> = {}): Listing {
  return { ...byId("P021"), ...overrides };
}
