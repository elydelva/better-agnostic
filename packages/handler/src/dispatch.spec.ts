import { describe, expect, test } from "bun:test";
import type { DispatchableEngine } from "./dispatch.js";
import { dispatch } from "./dispatch.js";

function createMockEngine(routes: DispatchableEngine["getRoutes"]): DispatchableEngine {
  return { getRoutes: routes };
}

describe("dispatch", () => {
  test("returns handler response for matched route", async () => {
    const engine = createMockEngine(() => [
      {
        method: "GET",
        path: "/ping",
        handler: async () => ({ status: 200, body: { pong: true } }),
      },
    ]);
    const req = {
      method: "GET",
      path: "/ping",
      params: {},
      query: {},
      body: null,
    };
    const res = await dispatch(engine, req);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ pong: true });
  });

  test("passes params to handler via request", async () => {
    const engine = createMockEngine(() => [
      {
        method: "GET",
        path: "/users/:id",
        handler: async (ctx) => ({
          status: 200,
          body: { id: ctx.req.params.id },
        }),
      },
    ]);
    const req = {
      method: "GET",
      path: "/users/abc-123",
      params: {},
      query: {},
      body: null,
    };
    const res = await dispatch(engine, req);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: "abc-123" });
  });

  test("returns 404 for unmatched route", async () => {
    const engine = createMockEngine(() => [
      { method: "GET", path: "/ping", handler: async () => ({ status: 200, body: {} }) },
    ]);
    const req = {
      method: "GET",
      path: "/nonexistent",
      params: {},
      query: {},
      body: null,
    };
    const res = await dispatch(engine, req);
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ code: "NOT_FOUND" });
  });

  test("wraps handler errors via errorToResponse", async () => {
    const engine = createMockEngine(() => [
      {
        method: "GET",
        path: "/fail",
        handler: async () => {
          throw new Error("handler boom");
        },
      },
    ]);
    const req = {
      method: "GET",
      path: "/fail",
      params: {},
      query: {},
      body: null,
    };
    const res = await dispatch(engine, req);
    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    });
  });

  test("strips basePath before matching", async () => {
    const engine = createMockEngine(() => [
      {
        method: "GET",
        path: "/ping",
        handler: async () => ({ status: 200, body: { pong: true } }),
      },
    ]);
    const req = {
      method: "GET",
      path: "/api/ping",
      params: {},
      query: {},
      body: null,
    };
    const res = await dispatch(engine, req, "/api");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ pong: true });
  });

  test("calls engine.init when defined", async () => {
    let initCalled = false;
    const engine = createMockEngine(() => [
      {
        method: "GET",
        path: "/ping",
        handler: async () => ({ status: 200, body: {} }),
      },
    ]);
    (engine as { init?: () => Promise<void> }).init = async () => {
      initCalled = true;
    };
    await dispatch(engine, {
      method: "GET",
      path: "/ping",
      params: {},
      query: {},
      body: null,
    });
    expect(initCalled).toBe(true);
  });
});
