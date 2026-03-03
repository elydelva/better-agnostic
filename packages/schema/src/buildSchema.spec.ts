import { describe, expect, test } from "bun:test";
import type { SchemaContributor } from "./buildSchema.js";
import { buildSchema } from "./buildSchema.js";

describe("buildSchema", () => {
  test("extracts contributions from contributors and merges", () => {
    const base: SchemaContributor = {
      schemaContribution: {
        tables: [{ name: "users", columns: { id: { type: "text", primaryKey: true } } }],
      },
    };
    const merged = buildSchema([base]);
    expect(merged.tables.users).toBeDefined();
    expect(merged.tables.users?.columns.id).toBeDefined();
  });

  test("mergeSchemas called with options", () => {
    const base: SchemaContributor = {
      schemaContribution: {
        tables: [{ name: "users", columns: { id: { type: "text" } } }],
      },
    };
    const merged = buildSchema([base], { tablePrefix: "pfx_" });
    expect(merged.tables.pfx_users).toBeDefined();
  });

  test("contributor without schemaContribution is ignored", () => {
    const withSchema: SchemaContributor = {
      schemaContribution: {
        tables: [{ name: "a", columns: { id: { type: "text" } } }],
      },
    };
    const withoutSchema: SchemaContributor = {};
    const merged = buildSchema([withSchema, withoutSchema]);
    expect(merged.tables.a).toBeDefined();
    expect(Object.keys(merged.tables)).toHaveLength(1);
  });
});
