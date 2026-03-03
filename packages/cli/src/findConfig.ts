import { existsSync } from "node:fs";
import { join } from "node:path";

export interface FindConfigOptions {
  names: string[];
  searchDirs?: string[];
  customPath?: string;
}

export interface FindConfigResult {
  path: string;
  cwd: string;
}

const DEFAULT_SEARCH_DIRS = [
  ".",
  "lib",
  "utils",
  "src",
  "src/lib",
  "src/utils",
  "app",
  "app/lib",
  "server",
];

export function findConfig(cwd: string, options: FindConfigOptions): FindConfigResult | null {
  const { names, searchDirs = DEFAULT_SEARCH_DIRS, customPath } = options;

  if (customPath) {
    const resolved = join(cwd, customPath);
    if (existsSync(resolved)) {
      return { path: resolved, cwd };
    }
    return null;
  }

  for (const dir of searchDirs) {
    const fullDir = join(cwd, dir);
    for (const name of names) {
      const candidate = join(fullDir, name);
      if (existsSync(candidate)) {
        return { path: candidate, cwd };
      }
    }
  }
  return null;
}
