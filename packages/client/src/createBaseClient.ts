import type { ClientOptions, ClientPlugin, ClientPluginResult } from "./types.js";

function runPlugins(
  plugins: ClientPlugin[],
  ctx: { baseURL: string; fetch: typeof globalThis.fetch; options: ClientOptions }
): ClientPluginResult {
  const endpoints: Record<string, unknown> = {};
  const extend: Record<string, Record<string, unknown>> = {};

  for (const plugin of plugins) {
    const r = plugin(ctx);
    const res = r instanceof Promise ? ({} as ClientPluginResult) : r;
    Object.assign(endpoints, res.endpoints);
    for (const [k, v] of Object.entries(res.extend ?? {})) {
      extend[k] = { ...(extend[k] ?? {}), ...v };
    }
  }
  return { endpoints, extend };
}

export interface CreateBaseClientOptions<TClient> extends ClientOptions {
  client: TClient;
}

export function createBaseClient<TClient extends Record<string, unknown>>(
  options: CreateBaseClientOptions<TClient>
): TClient {
  const { client, plugins: pluginsOption = [], ...fetchOpts } = options;
  const base = options.baseURL.replace(/\/$/, "");
  const ctx = {
    baseURL: base,
    fetch: options.fetchFn ?? globalThis.fetch,
    options: options as ClientOptions,
  };

  if (pluginsOption.length === 0) {
    return client;
  }

  const { endpoints = {}, extend = {} } = runPlugins(pluginsOption, ctx);

  let merged = { ...client };

  if (Object.keys(extend).length > 0) {
    merged = {
      ...merged,
      ...Object.fromEntries(
        Object.entries(extend).map(([k, v]) => {
          const existing = (merged as Record<string, unknown>)[k] as
            | Record<string, unknown>
            | undefined;
          const mergedVal =
            typeof existing === "object" && existing !== null && typeof v === "object" && v !== null
              ? { ...existing, ...v }
              : v;
          return [k, mergedVal];
        })
      ),
    } as TClient;
  }

  if (Object.keys(endpoints).length > 0) {
    merged = { ...merged, ...endpoints } as TClient;
  }

  return merged;
}
