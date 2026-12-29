import { z } from "zod";
import type { Listing } from "./types";

const optionalNumber = z
  .number()
  .finite()
  .nullish()
  .transform((v) => v ?? null);

/**
 * Source rows use snake_case. Identity fields are required; everything else may be
 * missing, because a listing with a gap should be shown and flagged, not dropped.
 */
export const listingSchema = z
  .object({
    id: z.string().min(1),
    address: z.string().min(1),
    city: z.string().min(1),
    state: z.string().length(2),
    zip: z.string().regex(/^\d{5}$/),
    property_type: z.string().min(1),
    beds: optionalNumber,
    baths: optionalNumber,
    sqft: optionalNumber,
    year_built: optionalNumber,
    lot_sqft: optionalNumber,
    list_price: optionalNumber,
    arv_estimate: optionalNumber,
    repair_estimate: optionalNumber,
    rent_estimate_monthly: optionalNumber,
    days_listed: optionalNumber,
    status: z.enum(["New", "Active", "Pending"]),
    source: z.string().min(1),
  })
  .transform((r): Listing => ({
    id: r.id,
    address: r.address,
    city: r.city,
    state: r.state,
    zip: r.zip,
    propertyType: r.property_type,
    beds: r.beds,
    baths: r.baths,
    sqft: r.sqft,
    yearBuilt: r.year_built,
    lotSqft: r.lot_sqft,
    listPrice: r.list_price,
    arvEstimate: r.arv_estimate,
    repairEstimate: r.repair_estimate,
    rentEstimateMonthly: r.rent_estimate_monthly,
    daysListed: r.days_listed,
    status: r.status,
    source: r.source,
  }));
