export interface CoreRequest<TAuth = unknown> {
  method: string;
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  auth?: TAuth;
}

export interface CoreResponse {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
  stream?: ReadableStream;
}

export type RouteHandler<TEngine = unknown, TAuth = unknown> = (ctx: {
  engine: TEngine;
  req: CoreRequest<TAuth>;
}) => Promise<CoreResponse> | CoreResponse;

export interface Route<TEngine = unknown, TAuth = unknown> {
  method: string;
  path: string;
  handler: RouteHandler<TEngine, TAuth>;
}
