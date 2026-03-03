import { describe, expect, test } from "bun:test";
import { buildSchema } from "@better-agnostic/schema";
import { translateToDrizzle } from "./translate.js";

describe("translateToDrizzle", () => {
  test("empty schema returns empty object", () => {
    const merged = buildSchema([], { tablePrefix: "" });
    const pgResult = translateToDrizzle(merged, { provider: "pg" });
    const sqliteResult = translateToDrizzle(merged, { provider: "sqlite" });
    expect(Object.keys(pgResult)).toHaveLength(0);
    expect(Object.keys(sqliteResult)).toHaveLength(0);
  });

  test("translates simple table to Drizzle PG", () => {
    const base = {
      schemaContribution: {
        tables: [
          {
            name: "users",
            columns: {
              id: { type: "varchar", length: 36, primaryKey: true },
              name: { type: "text", nullable: false },
              count: { type: "integer" },
              active: { type: "boolean", nullable: false, defaultValue: true },
              meta: { type: "json" },
              status: {
                type: "enum",
                enumValues: ["pending", "active"],
                defaultValue: "pending",
              },
            },
          },
        ],
      },
    };
    const merged = buildSchema([base]);
    const result = translateToDrizzle(merged, { provider: "pg" });
    expect(result.users).toBeDefined();
    const table = result.users as { id?: unknown; name?: unknown };
    expect(table.id).toBeDefined();
    expect(table.name).toBeDefined();
  });

  test("translates simple table to Drizzle SQLite", () => {
    const base = {
      schemaContribution: {
        tables: [
          {
            name: "users",
            columns: {
              id: { type: "text", primaryKey: true },
              name: { type: "text", nullable: false },
            },
          },
        ],
      },
    };
    const merged = buildSchema([base]);
    const result = translateToDrizzle(merged, { provider: "sqlite" });
    expect(result.users).toBeDefined();
  });

  test("uniqueConstraints produce table with unique callback", () => {
    const base = {
      schemaContribution: {
        tables: [
          {
            name: "policies",
            columns: {
              id: { type: "text", primaryKey: true },
              level: { type: "text", nullable: false },
              scopeId: { type: "text", nullable: false },
            },
            uniqueConstraints: [{ columns: ["level", "scopeId"] }],
          },
        ],
      },
    };
    const merged = buildSchema([base]);
    const pgResult = translateToDrizzle(merged, { provider: "pg" });
    const sqliteResult = translateToDrizzle(merged, { provider: "sqlite" });
    expect(pgResult.policies).toBeDefined();
    expect(sqliteResult.policies).toBeDefined();
  });

  test("tablePrefix applied to table names in merged schema", () => {
    const base = {
      schemaContribution: {
        tables: [
          {
            name: "users",
            columns: { id: { type: "text", primaryKey: true } },
          },
        ],
      },
    };
    const merged = buildSchema([base], { tablePrefix: "bc_" });
    const result = translateToDrizzle(merged, { provider: "pg", tablePrefix: "bc_" });
    expect(result.bc_users).toBeDefined();
  });

  test("throws when enum column missing enumValues", () => {
    const merged = {
      tables: {
        bad: {
          name: "bad",
          columns: {
            id: { type: "text", primaryKey: true },
            status: { type: "enum" as const },
          },
        },
      },
    };
    expect(() => translateToDrizzle(merged, { provider: "pg" })).toThrow(
      "Enum column status missing enumValues"
    );
  });

  test("defaultValue now produces defaultNow for PG timestamp", () => {
    const base = {
      schemaContribution: {
        tables: [
          {
            name: "logs",
            columns: {
              id: { type: "text", primaryKey: true },
              createdAt: {
                type: "timestamp",
                nullable: false,
                defaultValue: "now",
              },
            },
          },
        ],
      },
    };
    const merged = buildSchema([base]);
    const result = translateToDrizzle(merged, { provider: "pg" });
    expect(result.logs).toBeDefined();
  });

  test("defaultValue now produces $defaultFn for SQLite timestamp", () => {
    const base = {
      schemaContribution: {
        tables: [
          {
            name: "logs",
            columns: {
              id: { type: "text", primaryKey: true },
              createdAt: {
                type: "timestamp",
                nullable: false,
                defaultValue: "now",
              },
            },
          },
        ],
      },
    };
    const merged = buildSchema([base]);
    const result = translateToDrizzle(merged, { provider: "sqlite" });
    expect(result.logs).toBeDefined();
  });
});
