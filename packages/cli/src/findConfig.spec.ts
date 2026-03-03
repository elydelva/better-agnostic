import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { findConfig } from "./findConfig.js";

describe("findConfig", () => {
  test("returns null when no config exists", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-cli-"));
    try {
      const result = findConfig(dir, { names: ["config.ts", "conv.ts"] });
      expect(result).toBeNull();
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("finds config in root when in searchDirs", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-cli-"));
    try {
      writeFileSync(join(dir, "config.ts"), "export default {}");
      const result = findConfig(dir, {
        names: ["config.ts"],
        searchDirs: ["."],
      });
      expect(result).not.toBeNull();
      expect(result?.path).toContain("config.ts");
      expect(result?.cwd).toBe(dir);
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("finds config in subdir", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-cli-"));
    try {
      mkdirSync(join(dir, "lib"), { recursive: true });
      writeFileSync(join(dir, "lib", "conv.ts"), "export default {}");
      const result = findConfig(dir, {
        names: ["conv.ts"],
        searchDirs: [".", "lib"],
      });
      expect(result).not.toBeNull();
      expect(result?.path).toContain("conv.ts");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("customPath takes precedence when file exists", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-cli-"));
    try {
      mkdirSync(join(dir, "custom"), { recursive: true });
      writeFileSync(join(dir, "custom", "my-config.ts"), "export default {}");
      const result = findConfig(dir, {
        names: ["config.ts"],
        customPath: "custom/my-config.ts",
      });
      expect(result).not.toBeNull();
      expect(result?.path).toContain("my-config.ts");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("returns null when customPath does not exist", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-cli-"));
    try {
      const result = findConfig(dir, {
        names: ["config.ts"],
        customPath: "nonexistent/config.ts",
      });
      expect(result).toBeNull();
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});
