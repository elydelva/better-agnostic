import { findRoute } from "./routes.js";
import type { CoreRequest, CoreResponse } from "./types.js";
import { errorToResponse } from "./utils.js";

export interface DispatchableEngine<TAuth = unknown> {
  getRoutes(): Array<{
    method: string;
    path: string;
    handler: (ctx: unknown) => Promise<CoreResponse> | CoreResponse;
  }>;
  init?(): Promise<void>;
}

export async function dispatch<TEngine extends DispatchableEngine>(
  engine: TEngine,
  req: CoreRequest,
  basePath = ""
): Promise<CoreResponse> {
  if (typeof engine.init === "function") {
    await engine.init();
  }
  const path = basePath
    ? req.path.startsWith(basePath)
      ? req.path.slice(basePath.length) || "/"
      : req.path
    : req.path;
  const normalizedPath = path.replace(/\/$/, "") || "/";

  const routes = engine.getRoutes();
  const found = findRoute(routes, req.method, normalizedPath);
  if (!found) {
    return {
      status: 404,
      body: { code: "NOT_FOUND", message: "Route not found" },
    };
  }

  const { route, params } = found;
  const reqWithParams = { ...req, params };

  try {
    return await route.handler({ engine, req: reqWithParams });
  } catch (err) {
    return errorToResponse(err);
  }
}
