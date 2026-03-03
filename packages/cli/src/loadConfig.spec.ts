import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "bun:test";
import { loadConfig } from "./loadConfig.js";

describe("loadConfig", () => {
  test("imports module and calls getSchemaConfig", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-load-"));
    try {
      writeFileSync(join(dir, "config.js"), "export default { tablePrefix: 'my_' }");
      const result = await loadConfig(
        { path: join(dir, "config.js"), cwd: dir },
        {
          getSchemaConfig: (engine) => ({
            tablePrefix: (engine as { tablePrefix?: string }).tablePrefix ?? "",
            contributors: [],
          }),
        }
      );
      expect(result.engine).toBeDefined();
      expect(result.schemaConfig.tablePrefix).toBe("my_");
      expect(result.configPath).toContain("config.js");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("throws when module exports nothing", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-load-"));
    try {
      writeFileSync(join(dir, "empty.js"), "const x = 1;");
      await expect(
        loadConfig(
          { path: join(dir, "empty.js"), cwd: dir },
          {
            getSchemaConfig: () => ({ tablePrefix: "", contributors: [] }),
            exportNames: ["default", "engine"],
          }
        )
      ).rejects.toThrow("must export one of");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("uses exportNames to find export", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-load-"));
    try {
      writeFileSync(join(dir, "custom.js"), "export const engine = { tablePrefix: 'custom_' };");
      const result = await loadConfig(
        { path: join(dir, "custom.js"), cwd: dir },
        {
          getSchemaConfig: (e) => ({
            tablePrefix: (e as { tablePrefix?: string }).tablePrefix ?? "",
            contributors: [],
          }),
          exportNames: ["engine", "default"],
        }
      );
      expect(result.schemaConfig.tablePrefix).toBe("custom_");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});
