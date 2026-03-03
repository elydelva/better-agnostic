import { createFetch } from "@better-fetch/fetch";
import type { ReqHelpers } from "./types.js";

export interface CreateReqOptions {
  baseURL: string;
  fetchFn?: typeof globalThis.fetch;
  fetchOptions?: RequestInit;
  getHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
}

export function createReq(options: CreateReqOptions): ReqHelpers {
  const { baseURL, fetchFn = globalThis.fetch, fetchOptions, getHeaders } = options;
  const base = baseURL.replace(/\/$/, "");

  const $fetch = createFetch({
    baseURL: base,
    throw: true,
    fetch: fetchFn,
    ...fetchOptions,
  });

  const req = async <T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, string | number | undefined>
  ): Promise<T> => {
    const url = path.startsWith("/") ? path : `/${path}`;
    const opts: Record<string, unknown> = { method };
    if (body !== undefined) opts.body = body;
    if (query && Object.keys(query).length > 0) {
      opts.query = Object.fromEntries(
        Object.entries(query).filter(([, v]) => v !== undefined && v !== "")
      );
    }
    if (getHeaders) {
      const headers = await Promise.resolve(getHeaders());
      opts.headers = { ...(fetchOptions?.headers as Record<string, string>), ...headers };
    }
    const res = await $fetch(url, opts);
    return res as T;
  };

  const reqWithQuery = async <T>(
    method: string,
    path: string,
    query?: Record<string, string | number | undefined>
  ): Promise<T> => req<T>(method, path, undefined, query);

  return { req, reqWithQuery };
}
