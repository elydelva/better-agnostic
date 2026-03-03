import { describe, expect, test } from "bun:test";
import { ValidationError } from "@better-agnostic/errors";
import { parseBody } from "./parseBody.js";
import { z } from "zod";

const schema = z.object({ name: z.string(), count: z.number() });

describe("parseBody", () => {
  test("throws ValidationError when body is null", () => {
    const req = { body: null, params: {}, query: {} } as Parameters<typeof parseBody>[0];
    expect(() => parseBody(req, schema)).toThrow(ValidationError);
  });

  test("throws ValidationError when body is undefined", () => {
    const req = { body: undefined, params: {}, query: {} } as Parameters<typeof parseBody>[0];
    expect(() => parseBody(req, schema)).toThrow(ValidationError);
  });

  test("throws ValidationError when body is not an object", () => {
    const req = { body: "string", params: {}, query: {} } as Parameters<typeof parseBody>[0];
    expect(() => parseBody(req, schema)).toThrow(ValidationError);
  });

  test("throws ValidationError when body is array", () => {
    const req = { body: [], params: {}, query: {} } as Parameters<typeof parseBody>[0];
    expect(() => parseBody(req, schema)).toThrow(ValidationError);
  });

  test("parses valid body and returns typed result", () => {
    const req = {
      body: { name: "test", count: 42 },
      params: {},
      query: {},
    } as Parameters<typeof parseBody>[0];
    const result = parseBody(req, schema);
    expect(result).toEqual({ name: "test", count: 42 });
  });

  test("includes issues in metadata when Zod validation fails", () => {
    const req = {
      body: { name: 123, count: "not-a-number" },
      params: {},
      query: {},
    } as Parameters<typeof parseBody>[0];
    expect(() => parseBody(req, schema)).toThrow(ValidationError);
    try {
      parseBody(req, schema);
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).metadata?.issues).toBeDefined();
      expect(Array.isArray((err as ValidationError).metadata?.issues)).toBe(true);
    }
  });
});
