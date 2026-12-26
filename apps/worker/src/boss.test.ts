import { describe, expect, it, vi } from "vitest";

const { constructorOptions } = vi.hoisted(() => ({
  constructorOptions: [] as unknown[],
}));

vi.mock("pg-boss", () => ({
  PgBoss: class {
    constructor(options: unknown) {
      constructorOptions.push(options);
    }
  },
}));

import { assertDirectDatabaseUrl, createPgBoss } from "./boss";

const DIRECT_URL =
  "postgresql://osquest_worker_login:super-secret-password@ep-example.aws.neon.tech/osquest?sslmode=require";

describe("createPgBoss", () => {
  it("leaves schema creation to migration 0010", () => {
    createPgBoss(DIRECT_URL, { pollIntervalSeconds: 5, maintenanceIntervalSeconds: 120 });

    expect(constructorOptions).toEqual([
      expect.objectContaining({
        connectionString: DIRECT_URL,
        createSchema: false,
      }),
    ]);
  });

  it("rejects pooled Neon endpoints", () => {
    expect(() =>
      assertDirectDatabaseUrl(
        "postgresql://osquest_worker_login:pw@ep-example-pooler.aws.neon.tech/osquest",
      ),
    ).toThrow(/direct/i);
  });

  it("accepts direct Neon endpoints", () => {
    expect(() => assertDirectDatabaseUrl(DIRECT_URL)).not.toThrow();
  });
});
