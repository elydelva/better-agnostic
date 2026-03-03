import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "bun:test";
import { runMigrate } from "./runMigrate.js";

describe("runMigrate", () => {
  test("throws when config not found", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-migrate-"));
    try {
      await expect(
        runMigrate({
          cwd: dir,
          configNames: ["conv.ts"],
        })
      ).rejects.toThrow("No config file found");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("throws when no drizzle.config nor prisma found", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-migrate-"));
    try {
      writeFileSync(join(dir, "config.js"), "export default {}");
      await expect(
        runMigrate({
          cwd: dir,
          configNames: ["config.js"],
          searchDirs: ["."],
        })
      ).rejects.toThrow("No drizzle.config or prisma/schema.prisma found");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});
