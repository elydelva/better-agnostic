import {
  type CoreRequest,
  type DispatchableEngine,
  dispatch,
  parseJsonBody,
  queryToRecord,
} from "@better-agnostic/handler";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export interface FastifyHandlerOptions<TEngine, TAuth = unknown> {
  basePath?: string;
  getAuthContext?: (req: FastifyRequest) => Promise<TAuth | null> | TAuth | null;
  requireAuth?: boolean;
}

function getPath(req: FastifyRequest): string {
  const url = req.url;
  return url.includes("?") ? url.slice(0, url.indexOf("?")) : url;
}

async function toCoreRequest<TAuth>(
  req: FastifyRequest,
  options?: FastifyHandlerOptions<unknown, TAuth>
): Promise<CoreRequest<TAuth>> {
  const path = getPath(req);
  const query = queryToRecord(req.query as Record<string, unknown>);

  let body: unknown = null;
  if (req.method === "POST" || req.method === "PATCH") {
    body =
      typeof req.body === "object" && req.body !== null
        ? req.body
        : parseJsonBody(req.body != null ? String(req.body) : null);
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

async function sendResponse(
  reply: FastifyReply,
  status: number,
  body?: unknown,
  options?: { stream?: ReadableStream; headers?: Record<string, string> }
): Promise<void> {
  if (options?.stream) {
    if (options.headers) {
      for (const [k, v] of Object.entries(options.headers)) {
        reply.raw.setHeader(k, v);
      }
    }
    reply.raw.writeHead(status);
    const reader = options.stream.getReader();
    const pump = (): Promise<void> =>
      reader.read().then(({ done, value }) => {
        if (done) {
          reply.raw.end();
          return Promise.resolve();
        }
        reply.raw.write(Buffer.from(value));
        return pump();
      });
    await pump();
    return;
  }
  if (status === 204) {
    reply.status(204).send();
    return;
  }
  reply.status(status).send(body ?? null);
}

export function createFastifyHandler<TEngine extends DispatchableEngine, TAuth = unknown>(
  engine: TEngine,
  options?: FastifyHandlerOptions<TEngine, TAuth>
) {
  const basePathFromOptions = options?.basePath ?? "";

  return async function fastifyPlugin(
    fastify: FastifyInstance,
    opts: { prefix?: string }
  ): Promise<void> {
    const basePath = basePathFromOptions || opts?.prefix || "";

    const handlerOptions = options ?? {};
    const handler = async (req: FastifyRequest, reply: FastifyReply): Promise<void> => {
      const coreReq = await toCoreRequest(req, handlerOptions);
      if (handlerOptions.requireAuth && handlerOptions.getAuthContext && coreReq.auth == null) {
        await reply.status(401).send();
        return;
      }
      const coreRes = await dispatch(engine, coreReq, basePath);
      await sendResponse(reply, coreRes.status, coreRes.body, {
        stream: coreRes.stream,
        headers: coreRes.headers,
      });
    };

    fastify.route({
      method: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
      url: "/*",
      handler,
    });
  };
}
