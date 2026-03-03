import { existsSync } from "node:fs";
import { join } from "node:path";
import { findConfig } from "./findConfig.js";

export interface RunMigrateOptions {
  cwd: string;
  configNames: string[];
  searchDirs?: string[];
  configPath?: string;
}

async function run(cmd: string, args: string[], cwd: string): Promise<number> {
  const proc = Bun.spawn([cmd, ...args], {
    cwd,
    stdio: ["inherit", "inherit", "inherit"],
  });
  const exitCode = await proc.exited;
  return exitCode;
}

export async function runMigrate(options: RunMigrateOptions): Promise<void> {
  const { cwd, configNames, searchDirs, configPath } = options;

  const found = findConfig(cwd, {
    names: configNames,
    searchDirs,
    customPath: configPath,
  });

  if (!found) {
    throw new Error(
      `No config file found. Create one of [${configNames.join(", ")}] or use --config <path>`
    );
  }

  if (existsSync(join(cwd, "drizzle.config.ts")) || existsSync(join(cwd, "drizzle.config.js"))) {
    const code = await run("bunx", ["drizzle-kit", "push"], cwd);
    if (code !== 0) throw new Error(`drizzle-kit push exited with ${code}`);
    return;
  }

  if (existsSync(join(cwd, "prisma", "schema.prisma"))) {
    const code = await run("bunx", ["prisma", "db", "push"], cwd);
    if (code !== 0) throw new Error(`prisma db push exited with ${code}`);
    return;
  }

  throw new Error("No drizzle.config or prisma/schema.prisma found. Run generate first.");
}
