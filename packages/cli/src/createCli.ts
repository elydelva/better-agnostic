import { resolve } from "node:path";
import { cac } from "cac";
import { findConfig } from "./findConfig.js";
import type { RunGenerateOptions } from "./runGenerate.js";
import { runGenerate } from "./runGenerate.js";
import { runMigrate } from "./runMigrate.js";

export interface CliCommand {
  name: string;
  description: string;
  options?: Array<{ flag: string; description: string }>;
  action: (options: Record<string, unknown>) => Promise<void>;
}

export interface CreateCliOptions {
  name: string;
  version: string;
  configNames: string[];
  searchDirs?: string[];
  exportNames?: string[];
  getSchemaConfig: (engine: unknown) => {
    tablePrefix: string;
    contributors: import("@better-agnostic/schema").SchemaContributor[];
  };
  commands?: CliCommand[];
}

export function createCli(options: CreateCliOptions): void {
  const {
    name,
    version,
    configNames,
    searchDirs,
    exportNames,
    getSchemaConfig,
    commands = [],
  } = options;
  const cli = cac(name);
  cli.version(version);
  const cwd = process.cwd();

  cli
    .command("generate", "Generate schema (Drizzle or Prisma)")
    .option("--config <path>", "Path to config file")
    .option("--output <path>", "Output file path")
    .option("--yes", "Skip confirmation")
    .action(async (cmdOptions) => {
      try {
        const runOpts: RunGenerateOptions = {
          cwd,
          configNames,
          searchDirs,
          exportNames,
          configPath: cmdOptions.config,
          output: cmdOptions.output,
          getSchemaConfig,
        };
        const outputPath = await runGenerate(runOpts);
        console.log(`Schema written to ${outputPath}`);
      } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  cli
    .command("migrate", "Apply schema to database (drizzle-kit push or prisma db push)")
    .option("--config <path>", "Path to config file")
    .option("--yes", "Skip confirmation")
    .action(async (cmdOptions) => {
      try {
        await runMigrate({
          cwd,
          configNames,
          searchDirs,
          configPath: cmdOptions.config,
        });
      } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        process.exit(1);
      }
    });

  cli
    .command("info", "Show config location")
    .option("--config <path>", "Path to config file")
    .action((cmdOptions) => {
      const configPath = cmdOptions.config ? resolve(cwd, cmdOptions.config) : undefined;
      const found = findConfig(cwd, {
        names: configNames,
        searchDirs,
        customPath: configPath,
      });
      if (!found) {
        console.log(`No config found. Looking for: ${configNames.join(", ")}`);
        process.exit(1);
      }
      console.log("Config:", found.path);
    });

  for (const cmd of commands) {
    const c = cli.command(cmd.name, cmd.description);
    for (const opt of cmd.options ?? []) {
      c.option(opt.flag, opt.description);
    }
    c.action(cmd.action);
  }

  cli.help();
  cli.parse();
}
