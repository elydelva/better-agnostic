import type { MergedSchema, SchemaContribution } from "./SchemaLanguage.js";
import { mergeSchemas } from "./mergeSchemas.js";

export interface BuildSchemaOptions {
  tablePrefix?: string;
}

/** Plugin-like object that may provide a schema contribution */
export interface SchemaContributor {
  schemaContribution?: SchemaContribution;
}

/**
 * Builds the final merged schema from contributor contributions.
 * Each project passes its base schema + plugin contributions.
 * @param contributors - Array of objects with schemaContribution (base + plugins)
 * @param options - tablePrefix (e.g. "bc_", "bf_")
 */
export function buildSchema(
  contributors: SchemaContributor[],
  options?: BuildSchemaOptions
): MergedSchema {
  const contributions: SchemaContribution[] = [];
  for (const c of contributors) {
    if (c.schemaContribution) {
      contributions.push(c.schemaContribution);
    }
  }
  return mergeSchemas(contributions, options);
}
