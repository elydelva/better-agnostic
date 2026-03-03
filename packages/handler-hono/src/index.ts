import {
  type CoreRequest,
  type DispatchableEngine,
  dispatch,
  parseJsonBody,
  queryToRecord,
} from "@better-agnostic/handler";
import type { Context } from "hono";

export interface HonoHandlerOptions<TEngine, TAuth = unknown> {
  basePath?: string;
  getAuthContext?: (c: Context) => Promise<TAuth | null> | TAuth | null;
  requireAuth?: boolean;
}

async function toCoreRequest<TAuth>(
  c: Context,
  options?: HonoHandlerOptions<unknown, TAuth>
): Promise<CoreRequest<TAuth>> {
  const path = c.req.path;
  const query = queryToRecord(c.req.query() as Record<string, unknown>);

  let body: unknown = null;
  if (c.req.method === "POST" || c.req.method === "PATCH") {
    const raw = await c.req.text();
    body = parseJsonBody(raw || null);
  }

  const coreReq: CoreRequest<TAuth> = {
    method: c.req.method,
    path,
    params: {},
    query,
    body,
  };

  if (options?.getAuthContext) {
    const auth = await Promise.resolve(options.getAuthContext(c));
    if (auth != null) {
      coreReq.auth = auth;
    }
  }

  return coreReq;
}

export function createHonoHandler<TEngine extends DispatchableEngine, TAuth = unknown>(
  engine: TEngine,
  options?: HonoHandlerOptions<TEngine, TAuth>
) {
  const basePath = options?.basePath ?? "";

  return async (c: Context) => {
    const coreReq = await toCoreRequest(c, options);
    if (options?.requireAuth && options?.getAuthContext && coreReq.auth == null) {
      return c.body(null, 401);
    }
    const coreRes = await dispatch(engine, coreReq, basePath);

    if (coreRes.stream) {
      return new Response(coreRes.stream, {
        status: coreRes.status,
        headers: coreRes.headers,
      });
    }
    if (coreRes.status === 204) {
      return c.body(null, 204);
    }
    return c.json(coreRes.body ?? null, coreRes.status as 200 | 201 | 400 | 401 | 403 | 404 | 500);
  };
}
