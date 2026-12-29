/** A listing as received. Money fields are nullable because feeds can omit them. */
export interface Listing {
  id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  propertyType: string;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  yearBuilt: number | null;
  lotSqft: number | null;
  listPrice: number | null;
  arvEstimate: number | null;
  repairEstimate: number | null;
  rentEstimateMonthly: number | null;
  daysListed: number | null;
  status: string;
  source: string;
}
