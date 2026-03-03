import { describe, expect, test } from "bun:test";
import Fastify from "fastify";
import type { DispatchableEngine } from "@better-agnostic/handler";
import { createFastifyHandler } from "./index.js";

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

describe("createFastifyHandler", () => {
  test("returns plugin function", () => {
    const engine = createMockEngine();
    const plugin = createFastifyHandler(engine);
    expect(typeof plugin).toBe("function");
  });

  test("GET /ping returns 200 with body", async () => {
    const app = Fastify();
    await app.register(createFastifyHandler(createMockEngine()), { prefix: "/api" });
    const res = await app.inject({ method: "GET", url: "/api/ping" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ pong: true });
  });

  test("404 for unknown route", async () => {
    const app = Fastify();
    await app.register(createFastifyHandler(createMockEngine()), { prefix: "/api" });
    const res = await app.inject({ method: "GET", url: "/api/unknown" });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ code: "NOT_FOUND" });
  });

  test("basePath/prefix stripped before dispatch", async () => {
    const app = Fastify();
    await app.register(createFastifyHandler(createMockEngine(), { basePath: "/api" }), {
      prefix: "/api",
    });
    const res = await app.inject({ method: "GET", url: "/api/ping" });
    expect(res.statusCode).toBe(200);
  });

  test("params passed to handler", async () => {
    const app = Fastify();
    await app.register(createFastifyHandler(createMockEngine()), { prefix: "/" });
    const res = await app.inject({ method: "GET", url: "/users/abc-123" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ id: "abc-123" });
  });
});
