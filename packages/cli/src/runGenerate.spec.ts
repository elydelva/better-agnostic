import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, test } from "bun:test";
import { detectProvider, runGenerate } from "./runGenerate.js";

describe("detectProvider", () => {
  test("returns pg by default", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-detect-"));
    try {
      writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "test", dependencies: {} }));
      expect(detectProvider(dir)).toBe("pg");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("returns sqlite when better-sqlite3 in dependencies", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-detect-"));
    try {
      writeFileSync(
        join(dir, "package.json"),
        JSON.stringify({ name: "test", dependencies: { "better-sqlite3": "^11.0.0" } })
      );
      expect(detectProvider(dir)).toBe("sqlite");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("returns sqlite when @libsql/client in dependencies", () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-detect-"));
    try {
      writeFileSync(
        join(dir, "package.json"),
        JSON.stringify({ name: "test", devDependencies: { "@libsql/client": "^0.14.0" } })
      );
      expect(detectProvider(dir)).toBe("sqlite");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});

describe("runGenerate", () => {
  test("throws when config not found", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-gen-"));
    try {
      await expect(
        runGenerate({
          cwd: dir,
          configNames: ["conv.ts", "config.ts"],
          getSchemaConfig: () => ({ tablePrefix: "", contributors: [] }),
        })
      ).rejects.toThrow("No config file found");
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  test("calls onGenerate with correct args when config found", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ba-gen-"));
    try {
      writeFileSync(
        join(dir, "config.js"),
        "export default { getSchemaConfigForCLI: () => ({ tablePrefix: 'bc_', contributors: [] }) }"
      );
      let received: Record<string, unknown> = {};
      const outputPath = await runGenerate({
        cwd: dir,
        configNames: ["config.js"],
        searchDirs: ["."],
        getSchemaConfig: (e) =>
          typeof (e as { getSchemaConfigForCLI?: () => unknown }).getSchemaConfigForCLI ===
          "function"
            ? (
                e as {
                  getSchemaConfigForCLI: () => { tablePrefix: string; contributors: unknown[] };
                }
              ).getSchemaConfigForCLI()
            : { tablePrefix: "", contributors: [] },
        onGenerate: (schemaConfig, outPath, provider, configPath) => {
          received = { schemaConfig, outPath, provider, configPath };
          return outPath;
        },
      });
      expect(received.schemaConfig).toBeDefined();
      expect((received.schemaConfig as { tablePrefix: string }).tablePrefix).toBe("bc_");
      expect(received.provider).toBeDefined();
      expect(["pg", "sqlite"]).toContain(received.provider);
      expect(received.configPath).toContain("config.js");
      expect(outputPath).toBeDefined();
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});
