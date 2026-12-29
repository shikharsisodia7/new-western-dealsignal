import { z } from "zod";
import { assumptionsSchema, DEFAULT_ASSUMPTIONS, NO_SCENARIO, scenarioSchema } from "./finance/assumptions";

export const settingsSchema = z.strictObject({
  strategy: z.enum(["flip", "hold"]),
  /** Rank by return on money invested, or by dollars earned. */
  rankBy: z.enum(["return", "dollars"]),
  assumptions: assumptionsSchema,
  scenario: scenarioSchema,
});

export type Settings = z.infer<typeof settingsSchema>;
export type Strategy = Settings["strategy"];

export const DEFAULT_SETTINGS: Settings = {
  strategy: "flip",
  rankBy: "return",
  assumptions: DEFAULT_ASSUMPTIONS,
  scenario: NO_SCENARIO,
};

/** Stored settings may predate a schema change, so anything invalid becomes the defaults. */
export function parseSettings(value: unknown): Settings {
  const parsed = settingsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}
