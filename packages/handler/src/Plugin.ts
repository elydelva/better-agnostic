import type { SchemaContribution } from "@better-agnostic/schema";
import type { Route } from "./types.js";

export interface Plugin<THooks = Record<string, never>, TEngine = unknown> {
  name: string;
  version?: string;
  routes?: Route<TEngine>[];
  hooks?: Partial<THooks>;
  createServices?: (engine: TEngine) => Record<string, unknown>;
  init?(engine: TEngine): Promise<void> | void;
  schemaContribution?: SchemaContribution;
}
