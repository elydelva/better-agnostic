import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import type { DispatchableEngine } from "@better-agnostic/handler";
import { createHonoHandler } from "./index.js";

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

describe("createHonoHandler", () => {
  test("returns handler function", () => {
    const engine = createMockEngine();
    const handler = createHonoHandler(engine);
    expect(typeof handler).toBe("function");
  });

  test("GET /ping returns 200 with body", async () => {
    const app = new Hono();
    app.get("/api/*", createHonoHandler(createMockEngine(), { basePath: "/api" }));
    const res = await app.request("http://localhost/api/ping");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ pong: true });
  });

  test("404 for unknown route", async () => {
    const app = new Hono();
    app.get("/api/*", createHonoHandler(createMockEngine(), { basePath: "/api" }));
    const res = await app.request("http://localhost/api/unknown");
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: "NOT_FOUND" });
  });

  test("params passed to handler", async () => {
    const app = new Hono();
    app.get("/*", createHonoHandler(createMockEngine()));
    const res = await app.request("http://localhost/users/xyz");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "xyz" });
  });
});
