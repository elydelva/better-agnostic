import { describe, expect, test } from "bun:test";
import { createReq } from "./createReq.js";

describe("createReq", () => {
  test("returns object with req and reqWithQuery", () => {
    const helpers = createReq({
      baseURL: "https://api.example.com",
    });
    expect(typeof helpers.req).toBe("function");
    expect(typeof helpers.reqWithQuery).toBe("function");
  });

  test("req makes request and returns JSON", async () => {
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/ping" && req.method === "GET") {
          return Response.json({ pong: true });
        }
        return new Response("Not Found", { status: 404 });
      },
    });
    try {
      const helpers = createReq({
        baseURL: `http://localhost:${server.port}`,
      });
      const result = await helpers.req<{ pong: boolean }>("GET", "/ping");
      expect(result).toEqual({ pong: true });
    } finally {
      server.stop();
    }
  });

  test("reqWithQuery passes query params", async () => {
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/items" && url.searchParams.get("limit") === "10") {
          return Response.json({ items: [] });
        }
        return new Response("Not Found", { status: 404 });
      },
    });
    try {
      const helpers = createReq({
        baseURL: `http://localhost:${server.port}`,
      });
      const result = await helpers.reqWithQuery<{ items: unknown[] }>("GET", "/items", {
        limit: 10,
      });
      expect(result).toEqual({ items: [] });
    } finally {
      server.stop();
    }
  });
});
