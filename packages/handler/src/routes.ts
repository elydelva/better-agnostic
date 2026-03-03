import type { Plugin } from "./Plugin.js";
import { matchPath } from "./path.js";
import type { Route } from "./types.js";

export function buildRoutes<TEngine, TPlugin extends Plugin<Record<string, never>, TEngine>>(
  coreRoutes: Route<TEngine>[],
  plugins?: TPlugin[]
): Route<TEngine>[] {
  const pluginRoutes = plugins?.flatMap((p) => p.routes ?? []) ?? [];
  return [...coreRoutes, ...pluginRoutes];
}

export function findRoute<TEngine>(
  routesToSearch: Route<TEngine>[],
  method: string,
  path: string
): { route: Route<TEngine>; params: Record<string, string> } | null {
  const normalizedPath = path.replace(/\/$/, "") || "/";
  for (const route of routesToSearch) {
    if (route.method !== method) continue;
    const { matches, params } = matchPath(route.path, normalizedPath);
    if (matches) return { route, params };
  }
  return null;
}
