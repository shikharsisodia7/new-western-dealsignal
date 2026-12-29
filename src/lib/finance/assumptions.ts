import { z } from "zod";

// Zod tests for eval() to speed itself up. The site's security policy blocks eval, and Firefox logs each try.
z.config({ jitless: true });

/** A percentage entered by a person: 8 means 8%. */
const pct = (min: number, max: number) => z.number().min(min).max(max);

export const TAX_CITIES = [
  "Atlanta, GA",
  "Dallas, TX",
  "Fort Worth, TX",
  "Houston, TX",
  "Indianapolis, IN",
  "Kansas City, MO",
  "Memphis, TN",
] as const;

export const INSURANCE_STATES = ["GA", "IN", "MO", "TN", "TX"] as const;

/** Limits for each local tax and insurance rate, in percent. */
export const LOCAL_RATE_RANGE = { min: 0, max: 10 };
const localRate = pct(LOCAL_RATE_RANGE.min, LOCAL_RATE_RANGE.max);

export const assumptionsSchema = z.strictObject({
  buyingPct: pct(0, 15),
  holdingMonths: z.number().min(0).max(36),
  carryMonthly: z.number().min(0).max(5000),
  sellingPct: pct(0, 25),
  vacancyPct: pct(0, 60),
  managementPct: pct(0, 40),
  maintenancePct: pct(0, 10),
  insuranceUpliftPct: pct(0, 200),
  taxPctByCity: z.record(z.enum(TAX_CITIES), localRate),
  insurancePctByState: z.record(z.enum(INSURANCE_STATES), localRate),
  targetFlipRoiPct: pct(0, 200),
  targetYieldPct: pct(1, 50),
});

export type Assumptions = z.infer<typeof assumptionsSchema>;

/** Sources and reasoning for each value: docs/financial-methodology.md. */
export const DEFAULT_ASSUMPTIONS: Assumptions = {
  buyingPct: 2,
  holdingMonths: 6,
  carryMonthly: 400,
  sellingPct: 8,
  vacancyPct: 8,
  managementPct: 10,
  maintenancePct: 1,
  insuranceUpliftPct: 25,
  taxPctByCity: {
    "Atlanta, GA": 0.89,
    "Dallas, TX": 1.45,
    "Fort Worth, TX": 1.54,
    "Houston, TX": 1.5,
    "Indianapolis, IN": 0.89,
    "Kansas City, MO": 1.13,
    "Memphis, TN": 0.97,
  },
  insurancePctByState: { GA: 0.77, IN: 0.96, MO: 1.26, TN: 1.07, TX: 1.53 },
  targetFlipRoiPct: 20,
  targetYieldPct: 7,
};

/** Changes layered on top of the listing's estimates. All zeros means the baseline. */
export const scenarioSchema = z.strictObject({
  repairPct: z.number().min(-50).max(100),
  arvPct: z.number().min(-50).max(50),
  rentPct: z.number().min(-50).max(50),
  vacancyPts: z.number().min(0).max(50),
});

export type Scenario = z.infer<typeof scenarioSchema>;

export const NO_SCENARIO: Scenario = { repairPct: 0, arvPct: 0, rentPct: 0, vacancyPts: 0 };

export function isBaseline(s: Scenario): boolean {
  return s.repairPct === 0 && s.arvPct === 0 && s.rentPct === 0 && s.vacancyPts === 0;
}
