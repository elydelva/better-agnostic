import { describe, expect, test } from "bun:test";
import {
  PermissionDeniedError,
  RateLimitError,
  ValidationError,
  isBaseError,
  toJsonPayload,
} from "./index.js";

describe("isBaseError", () => {
  test("returns true for ValidationError", () => {
    expect(isBaseError(new ValidationError("bad"))).toBe(true);
  });

  test("returns true for PermissionDeniedError", () => {
    expect(isBaseError(new PermissionDeniedError("action"))).toBe(true);
  });

  test("returns true for RateLimitError", () => {
    expect(isBaseError(new RateLimitError())).toBe(true);
  });

  test("returns false for Error", () => {
    expect(isBaseError(new Error("generic"))).toBe(false);
  });

  test("returns false for string", () => {
    expect(isBaseError("oops")).toBe(false);
  });

  test("returns false for null", () => {
    expect(isBaseError(null)).toBe(false);
  });
});

describe("toJsonPayload", () => {
  test("returns code and message", () => {
    const err = new ValidationError("bad input");
    const payload = toJsonPayload(err);
    expect(payload).toMatchObject({ code: "VALIDATION_ERROR", message: "bad input" });
  });

  test("includes retryAfter when set", () => {
    const err = new RateLimitError(60);
    const payload = toJsonPayload(err);
    expect(payload.retryAfter).toBe(60);
  });

  test("omits retryAfter when not set", () => {
    const err = new ValidationError("bad");
    const payload = toJsonPayload(err);
    expect(payload).not.toHaveProperty("retryAfter");
  });

  test("includes issues when metadata.issues present", () => {
    const err = new ValidationError("bad", {
      metadata: { issues: [{ path: "name", message: "required" }] },
    });
    const payload = toJsonPayload(err);
    expect(payload.issues).toEqual([{ path: "name", message: "required" }]);
  });
});

describe("ValidationError", () => {
  test("has code VALIDATION_ERROR and statusCode 400", () => {
    const err = new ValidationError("invalid");
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.statusCode).toBe(400);
  });
});

describe("PermissionDeniedError", () => {
  test("has code FORBIDDEN and statusCode 403", () => {
    const err = new PermissionDeniedError("write");
    expect(err.code).toBe("FORBIDDEN");
    expect(err.statusCode).toBe(403);
  });

  test("message includes action and scope when provided", () => {
    const err = new PermissionDeniedError("write", "project:123");
    expect(err.message).toContain("write");
    expect(err.message).toContain("project:123");
  });
});

describe("RateLimitError", () => {
  test("has code RATE_LIMIT and statusCode 429", () => {
    const err = new RateLimitError();
    expect(err.code).toBe("RATE_LIMIT");
    expect(err.statusCode).toBe(429);
  });

  test("retryAfter in payload when provided", () => {
    const err = new RateLimitError(30);
    expect(err.retryAfter).toBe(30);
    expect(toJsonPayload(err).retryAfter).toBe(30);
  });
});
