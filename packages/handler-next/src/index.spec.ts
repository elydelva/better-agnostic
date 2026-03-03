import { describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import type { DispatchableEngine } from "@better-agnostic/handler";
import { createNextHandler } from "./index.js";

function createMockEngine(): DispatchableEngine {
  return {
    getRoutes: () => [
      {
        method: "GET",
        path: "/ping",
        handler: async () => ({ status: 200, body: { pong: true } }),
      },
      {
        method: "GET",
        path: "/users/:id",
        handler: async (ctx) => ({
          status: 200,
          body: { id: (ctx as { req: { params: Record<string, string> } }).req.params.id },
        }),
      },
    ],
  };
}

function createNextRequest(url: string, options?: { method?: string }) {
  return new NextRequest(url, { method: options?.method ?? "GET" });
}

describe("createNextHandler", () => {
  test("returns object with GET, POST, PATCH, DELETE", () => {
    const engine = createMockEngine();
    const handler = createNextHandler(engine);
    expect(typeof handler.GET).toBe("function");
    expect(typeof handler.POST).toBe("function");
    expect(typeof handler.PATCH).toBe("function");
    expect(typeof handler.DELETE).toBe("function");
  });

  test("GET /ping returns 200 with body", async () => {
    const handler = createNextHandler(createMockEngine());
    const req = createNextRequest("http://localhost/ping");
    const res = await handler.GET(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ pong: true });
  });

  test("404 for unknown route", async () => {
    const handler = createNextHandler(createMockEngine());
    const req = createNextRequest("http://localhost/unknown");
    const res = await handler.GET(req);
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: "NOT_FOUND" });
  });

  test("basePath stripped before dispatch", async () => {
    const handler = createNextHandler(createMockEngine(), { basePath: "/api" });
    const req = createNextRequest("http://localhost/api/ping");
    const res = await handler.GET(req);
    expect(res.status).toBe(200);
  });

  test("params passed to handler", async () => {
    const handler = createNextHandler(createMockEngine());
    const req = createNextRequest("http://localhost/users/xyz");
    const res = await handler.GET(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "xyz" });
  });
});
