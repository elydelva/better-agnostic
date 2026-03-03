import { describe, expect, test } from "bun:test";
import { createBaseClient } from "./createBaseClient.js";

describe("createBaseClient", () => {
  test("returns client unchanged when plugins empty", () => {
    const client = { ping: () => "pong" };
    const result = createBaseClient({
      baseURL: "https://api.example.com",
      client,
    });
    expect(result).toBe(client);
    expect(result.ping()).toBe("pong");
  });

  test("merges endpoints from plugins", async () => {
    const client = { base: "value" };
    const plugin = () => ({
      endpoints: { custom: async () => ({ id: "1" }) },
    });
    const result = createBaseClient({
      baseURL: "https://api.example.com",
      client,
      plugins: [plugin],
    });
    expect(result.base).toBe("value");
    expect(typeof result.custom).toBe("function");
    expect(await (result.custom as () => Promise<unknown>)()).toEqual({ id: "1" });
  });

  test("merges extend from plugins", () => {
    const client = { users: { list: () => [] } };
    const plugin = () => ({
      extend: {
        users: { create: (data: { name: string }) => ({ ...data, id: "u1" }) },
      },
    });
    const result = createBaseClient({
      baseURL: "https://api.example.com",
      client,
      plugins: [plugin],
    });
    expect(result.users).toHaveProperty("list");
    expect(result.users).toHaveProperty("create");
  });

  test("strips trailing slash from baseURL", () => {
    const client = {};
    const plugin = (ctx: { baseURL: string }) => {
      expect(ctx.baseURL).toBe("https://api.example.com");
      return {};
    };
    createBaseClient({
      baseURL: "https://api.example.com/",
      client,
      plugins: [plugin],
    });
  });
});
