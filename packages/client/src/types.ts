export interface ClientPluginContext {
  baseURL: string;
  fetch: typeof globalThis.fetch;
  options: ClientOptions;
}

export interface ClientOptions {
  baseURL: string;
  fetchFn?: typeof globalThis.fetch;
  fetchOptions?: RequestInit;
  getHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
  plugins?: ClientPlugin[];
}

export interface ClientPluginResult {
  schemaExtension?: Record<string, unknown>;
  endpoints?: Record<string, unknown>;
  extend?: Record<string, Record<string, unknown>>;
}

export type ClientPlugin = (
  ctx: ClientPluginContext
) => ClientPluginResult | Promise<ClientPluginResult>;

export interface ReqHelpers {
  req: <T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, string | number | undefined>
  ) => Promise<T>;
  reqWithQuery: <T>(
    method: string,
    path: string,
    query?: Record<string, string | number | undefined>
  ) => Promise<T>;
}
