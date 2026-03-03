import {
  type CoreRequest,
  type DispatchableEngine,
  dispatch,
  parseJsonBody,
  queryToRecord,
} from "@better-agnostic/handler";
import type { Request, RequestHandler, Response } from "express";

export interface ExpressHandlerOptions<TEngine, TAuth = unknown> {
  basePath?: string;
  getAuthContext?: (req: Request) => Promise<TAuth | null> | TAuth | null;
  requireAuth?: boolean;
}

async function toCoreRequest<TAuth>(
  req: Request,
  options?: ExpressHandlerOptions<unknown, TAuth>
): Promise<CoreRequest<TAuth>> {
  const path = req.path;
  const query = queryToRecord(req.query as Record<string, unknown>);

  let body: unknown = null;
  if (req.method === "POST" || req.method === "PATCH") {
    body =
      typeof req.body === "object" && req.body !== null
        ? req.body
        : parseJsonBody(req.body != null ? String(req.body) : null);
  }

  const coreReq: CoreRequest<TAuth> = {
    method: req.method,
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

async function sendResponse(
  res: Response,
  status: number,
  body?: unknown,
  options?: { stream?: ReadableStream; headers?: Record<string, string> }
): Promise<void> {
  if (options?.stream) {
    res.writeHead(status, options.headers);
    const reader = options.stream.getReader();
    const pump = (): Promise<void> =>
      reader.read().then(({ done, value }) => {
        if (done) {
          res.end();
          return Promise.resolve();
        }
        res.write(Buffer.from(value));
        return pump();
      });
    await pump();
    return;
  }
  if (status === 204) {
    res.sendStatus(204);
    return;
  }
  res.status(status).json(body ?? null);
}

export function createExpressHandler<TEngine extends DispatchableEngine, TAuth = unknown>(
  engine: TEngine,
  options?: ExpressHandlerOptions<TEngine, TAuth>
): RequestHandler {
  const basePath = options?.basePath ?? "";

  return async (req: Request, res: Response) => {
    const coreReq = await toCoreRequest(req, options);
    if (options?.requireAuth && options?.getAuthContext && coreReq.auth == null) {
      res.status(401).end();
      return;
    }
    const coreRes = await dispatch(engine, coreReq, basePath);
    await sendResponse(res, coreRes.status, coreRes.body, {
      stream: coreRes.stream,
      headers: coreRes.headers,
    });
  };
}
