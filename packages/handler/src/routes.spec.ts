import { describe, expect, test } from "bun:test";
import { buildRoutes, findRoute } from "./routes.js";

const coreRoutes = [
  {
    method: "GET",
    path: "/ping",
    handler: async () => ({ status: 200, body: { pong: true } }),
  },
  {
    method: "GET",
    path: "/users/:id",
    handler: async () => ({ status: 200, body: {} }),
  },
];

describe("findRoute", () => {
  test("matches method and path", () => {
    const result = findRoute(coreRoutes, "GET", "/ping");
    expect(result).not.toBeNull();
    expect(result?.route.method).toBe("GET");
    expect(result?.route.path).toBe("/ping");
    expect(result?.params).toEqual({});
  });

  test("matches with params", () => {
    const result = findRoute(coreRoutes, "GET", "/users/abc-123");
    expect(result).not.toBeNull();
    expect(result?.params).toEqual({ id: "abc-123" });
  });

  test("returns null for unknown path", () => {
    const result = findRoute(coreRoutes, "GET", "/unknown/resource");
    expect(result).toBeNull();
  });

  test("returns null for wrong method", () => {
    const result = findRoute(coreRoutes, "POST", "/ping");
    expect(result).toBeNull();
  });

  test("strips trailing slash from path", () => {
    const result = findRoute(coreRoutes, "GET", "/users/abc-1/");
    expect(result).not.toBeNull();
    expect(result?.params).toEqual({ id: "abc-1" });
  });
});

describe("buildRoutes", () => {
  test("merges core and plugin routes", () => {
    const plugin = {
      name: "test",
      routes: [
        {
          method: "GET",
          path: "/custom",
          handler: async () => ({ status: 200, body: {} }),
        },
      ],
    };
    const routes = buildRoutes(coreRoutes, [plugin]);
    const result = findRoute(routes, "GET", "/custom");
    expect(result).not.toBeNull();
    expect(result?.route.path).toBe("/custom");
  });

  test("plugin without routes OK", () => {
    const plugin = { name: "empty" };
    const routes = buildRoutes(coreRoutes, [plugin]);
    expect(routes).toHaveLength(coreRoutes.length);
  });
});
