import { describe, expect, test } from "bun:test";
import express from "express";
import type { DispatchableEngine } from "@better-agnostic/handler";
import { createExpressHandler } from "./index.js";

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

describe("createExpressHandler", () => {
  test("returns handler function", () => {
    const engine = createMockEngine();
    const handler = createExpressHandler(engine);
    expect(typeof handler).toBe("function");
  });

  test("GET /ping returns 200 with body", async () => {
    const app = express();
    app.use(express.json());
    app.use("/api", createExpressHandler(createMockEngine(), { basePath: "/api" }));
    const server = app.listen(0);
    const port = (server.address() as { port: number }).port;
    try {
      const resp = await fetch(`http://localhost:${port}/api/ping`);
      expect(resp.status).toBe(200);
      expect(await resp.json()).toEqual({ pong: true });
    } finally {
      server.close();
    }
  });

  test("404 for unknown route", async () => {
    const app = express();
    app.use(express.json());
    app.use("/api", createExpressHandler(createMockEngine(), { basePath: "/api" }));
    const server = app.listen(0);
    const port = (server.address() as { port: number }).port;
    try {
      const resp = await fetch(`http://localhost:${port}/api/unknown`);
      expect(resp.status).toBe(404);
      expect(await resp.json()).toMatchObject({ code: "NOT_FOUND" });
    } finally {
      server.close();
    }
  });

  test("params passed to handler", async () => {
    const app = express();
    app.use(createExpressHandler(createMockEngine()));
    const server = app.listen(0);
    const port = (server.address() as { port: number }).port;
    try {
      const resp = await fetch(`http://localhost:${port}/users/abc`);
      expect(resp.status).toBe(200);
      expect(await resp.json()).toEqual({ id: "abc" });
    } finally {
      server.close();
    }
  });
});
