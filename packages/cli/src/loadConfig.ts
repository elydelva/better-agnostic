import { pathToFileURL } from "node:url";
import type { SchemaContributor } from "@better-agnostic/schema";
import type { FindConfigResult } from "./findConfig.js";

export interface LoadConfigOptions {
  exportNames?: string[];
  getSchemaConfig: (engine: unknown) => { tablePrefix: string; contributors: SchemaContributor[] };
}

export interface LoadConfigResult {
  engine: unknown;
  schemaConfig: { tablePrefix: string; contributors: SchemaContributor[] };
  configPath: string;
}

export async function loadConfig(
  result: FindConfigResult,
  options: LoadConfigOptions
): Promise<LoadConfigResult> {
  const { exportNames = ["default"], getSchemaConfig } = options;

  const url = pathToFileURL(result.path).href;
  const mod = await import(url);

  let engine: unknown = undefined;
  for (const name of exportNames) {
    engine = mod[name as keyof typeof mod];
    if (engine != null) break;
  }

  if (engine == null) {
    throw new Error(`Config file ${result.path} must export one of: ${exportNames.join(", ")}`);
  }

  const resolved =
    typeof engine === "function" ? await (engine as () => Promise<unknown>)() : engine;
  const schemaConfig = getSchemaConfig(resolved);

  return {
    engine: resolved,
    schemaConfig,
    configPath: result.path,
  };
}
