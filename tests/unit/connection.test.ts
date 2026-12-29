import { describe, expect, it } from "vitest";
import { withVerifiedTls } from "@/db/connection";
import { readEnv } from "@/env";

describe("database connection", () => {
  it("upgrades sslmode and leaves the rest of the URL alone", () => {
    expect(withVerifiedTls("postgres://u:p@h/db?sslmode=require&channel_binding=require")).toBe(
      "postgres://u:p@h/db?sslmode=verify-full&channel_binding=require",
    );
    expect(withVerifiedTls("postgres://u:p@localhost:5432/db")).toBe("postgres://u:p@localhost:5432/db");
  });
  it("names a bad variable without printing its value", () => {
    expect(() => readEnv({ DATABASE_URL: "mysql://user:hunter2@host" })).toThrow(/DATABASE_URL/);
    expect(() => readEnv({ DATABASE_URL: "mysql://user:hunter2@host" })).not.toThrow(/hunter2/);
  });
});
