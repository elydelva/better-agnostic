import {
  type CoreRequest,
  type DispatchableEngine,
  dispatch,
  parseJsonBody,
} from "@better-agnostic/handler";
import type { NextRequest } from "next/server";

export interface NextHandlerOptions<TEngine, TAuth = unknown> {
  basePath?: string;
  getAuthContext?: (req: NextRequest) => Promise<TAuth | null> | TAuth | null;
  requireAuth?: boolean;
}

async function toCoreRequest<TAuth>(
  req: NextRequest,
  options?: NextHandlerOptions<unknown, TAuth>
): Promise<CoreRequest<TAuth>> {
  const url = req.nextUrl ?? new URL(req.url);
  const path = url.pathname;
  const query: Record<string, string> = {};
  url.searchParams.forEach((v, k) => {
    query[k] = v;
  });

  let body: unknown = null;
  if (req.method === "POST" || req.method === "PATCH") {
    body = parseJsonBody(await req.text());
  }

  const coreReq: CoreRequest<TAuth> = {
    method: req.method ?? "GET",
    path,
    params: {},
    query,
    body,
  };

  if (options?.getAuthContext) {
    const auth = await Promise.resolve(options.getAuthContext(req));
    if (auth != null) {
      coreReq.auth = auth;
    }
  }

  return coreReq;
}

function toNextResponse(
  status: number,
  body?: unknown,
  options?: { stream?: ReadableStream; headers?: Record<string, string> }
): Response {
  if (options?.stream) {
    return new Response(options.stream, {
      status,
      headers: options.headers,
    });
  }
  if (status === 204) {
    return new Response(null, { status: 204 });
  }
  return Response.json(body ?? null, { status });
}

async function handle<TEngine extends DispatchableEngine, TAuth>(
  engine: TEngine,
  req: NextRequest,
  options: NextHandlerOptions<TEngine, TAuth>
): Promise<Response> {
  const basePath = options.basePath ?? "";
  const coreReq = await toCoreRequest(req, options);
  if (options.requireAuth && options.getAuthContext && coreReq.auth == null) {
    return new Response(null, { status: 401 });
  }
  const coreRes = await dispatch(engine, coreReq, basePath);
  return toNextResponse(coreRes.status, coreRes.body, {
    stream: coreRes.stream,
    headers: coreRes.headers,
  });
}

export function createNextHandler<TEngine extends DispatchableEngine, TAuth = unknown>(
  engine: TEngine,
  options?: NextHandlerOptions<TEngine, TAuth>
) {
  const opts = options ?? {};

  return {
    GET: (req: NextRequest, _context?: { params?: Promise<{ slug?: string[] }> }) =>
      handle(engine, req, opts),
    POST: (req: NextRequest) => handle(engine, req, opts),
    PATCH: (req: NextRequest) => handle(engine, req, opts),
    DELETE: (req: NextRequest) => handle(engine, req, opts),
  };
}
