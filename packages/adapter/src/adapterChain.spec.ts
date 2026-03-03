import { describe, expect, test } from "bun:test";
import type { BaseAdapter } from "./index.js";
import { adapterChain } from "./adapterChain.js";

describe("adapterChain", () => {
  test("throws when zero adapters", () => {
    expect(() => adapterChain()).toThrow("adapterChain requires at least one adapter");
  });

  test("returns sole adapter when one provided", () => {
    const adapter: BaseAdapter = { onReady: async () => {} };
    const result = adapterChain(adapter);
    expect(result).toBe(adapter);
  });

  test("onReady tries chain and succeeds on first success", async () => {
    const failAdapter: BaseAdapter = {
      onReady: async () => {
        throw new Error("fail");
      },
    };
    const successAdapter: BaseAdapter = { onReady: async () => {} };
    const chain = adapterChain(failAdapter, successAdapter);
    await expect(chain.onReady()).resolves.toBeUndefined();
  });

  test("onReady rejects after last adapter fails", async () => {
    const fail1: BaseAdapter = {
      onReady: async () => {
        throw new Error("1");
      },
    };
    const fail2: BaseAdapter = {
      onReady: async () => {
        throw new Error("2");
      },
    };
    const chain = adapterChain(fail1, fail2);
    await expect(chain.onReady()).rejects.toThrow("2");
  });
});
