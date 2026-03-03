import type { ColumnDef, MergedSchema } from "@better-agnostic/schema";
import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";
import type { PgColumn, PgColumnBuilderBase } from "drizzle-orm/pg-core";
import {
  blob,
  integer as sqliteInteger,
  sqliteTable,
  text as sqliteText,
  unique as sqliteUnique,
} from "drizzle-orm/sqlite-core";
import type { SQLiteColumn, SQLiteColumnBuilderBase } from "drizzle-orm/sqlite-core";

function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

function columnDefToDrizzlePg(
  key: string,
  def: ColumnDef,
  tablePrefix: string,
  tableLogicalName: string
): PgColumnBuilderBase {
  const dbName = camelToSnake(key);

  switch (def.type) {
    case "varchar": {
      const col = varchar(dbName, { length: def.length ?? 255 });
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue !== undefined && def.defaultValue !== "now") {
        return col.default(def.defaultValue as string);
      }
      return col;
    }
    case "text": {
      const col = text(dbName);
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      return col;
    }
    case "integer":
    case "bigint": {
      const col = integer(dbName);
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue !== undefined) return col.default(def.defaultValue as number);
      return col;
    }
    case "boolean": {
      const col = boolean(dbName);
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue === true) return col.default(true);
      if (def.defaultValue === false) return col.default(false);
      return col;
    }
    case "timestamp":
    case "date": {
      const col = timestamp(dbName);
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue === "now") return col.defaultNow();
      return col;
    }
    case "jsonb":
    case "json": {
      const col = jsonb(dbName);
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      return col;
    }
    case "enum": {
      if (!def.enumValues || def.enumValues.length === 0) {
        throw new Error(`Enum column ${key} missing enumValues`);
      }
      const enumName = `${tablePrefix}${tableLogicalName}_${key}_enum`;
      const pgEnumVal = pgEnum(enumName, def.enumValues as [string, ...string[]]);
      const col = pgEnumVal(dbName);
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue) return col.default(def.defaultValue as string);
      return col;
    }
    default:
      throw new Error(`Unsupported column type: ${(def as ColumnDef).type}`);
  }
}

function columnDefToDrizzleSqlite(
  key: string,
  def: ColumnDef,
  tablePrefix: string,
  tableLogicalName: string
): SQLiteColumnBuilderBase {
  const dbName = camelToSnake(key);

  switch (def.type) {
    case "varchar":
    case "text": {
      const col = sqliteText(dbName);
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue !== undefined && def.defaultValue !== "now") {
        return col.default(def.defaultValue as string);
      }
      return col;
    }
    case "integer": {
      const col = sqliteInteger(dbName);
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue !== undefined) return col.default(def.defaultValue as number);
      return col;
    }
    case "bigint": {
      const col = blob(dbName, { mode: "bigint" });
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      return col;
    }
    case "boolean": {
      const col = sqliteInteger(dbName, { mode: "boolean" });
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue === true) return col.default(true);
      if (def.defaultValue === false) return col.default(false);
      return col;
    }
    case "timestamp":
    case "date": {
      const col = sqliteInteger(dbName, { mode: "timestamp" });
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue === "now") return col.$defaultFn(() => new Date());
      return col;
    }
    case "jsonb":
    case "json": {
      const col = sqliteText(dbName, { mode: "json" });
      if (def.primaryKey) return col.primaryKey();
      if (def.nullable === false) return col.notNull();
      return col;
    }
    case "enum": {
      if (!def.enumValues || def.enumValues.length === 0) {
        throw new Error(`Enum column ${key} missing enumValues`);
      }
      const col = sqliteText(dbName, {
        enum: def.enumValues as [string, ...string[]],
      });
      if (def.nullable === false) return col.notNull();
      if (def.defaultValue) return col.default(def.defaultValue as string);
      return col;
    }
    default:
      throw new Error(`Unsupported column type: ${(def as ColumnDef).type}`);
  }
}

export interface TranslateToDrizzleOptions {
  provider: "pg" | "sqlite";
  tablePrefix?: string;
}

export function translateToDrizzle(
  merged: MergedSchema,
  options: TranslateToDrizzleOptions
): Record<string, unknown> {
  const prefix = options.tablePrefix ?? "";
  const result: Record<string, unknown> = {};
  const tableNames = Object.keys(merged.tables).sort();

  if (options.provider === "sqlite") {
    for (const tableName of tableNames) {
      const def = merged.tables[tableName];
      if (!def) continue;

      const logicalName = prefix ? tableName.slice(prefix.length) : tableName;

      const columns: Record<string, SQLiteColumnBuilderBase> = {};
      for (const [key, colDef] of Object.entries(def.columns)) {
        columns[key] = columnDefToDrizzleSqlite(key, colDef, prefix, logicalName);
      }

      const uniqueConstraints = def.uniqueConstraints;
      if (uniqueConstraints && uniqueConstraints.length > 0) {
        const table = sqliteTable(tableName, columns, (t) => {
          const out: ReturnType<ReturnType<typeof sqliteUnique>["on"]>[] = [];
          for (const uc of uniqueConstraints) {
            const refs = uc.columns
              .map((colName) => (t as Record<string, SQLiteColumn>)[colName])
              .filter((x): x is SQLiteColumn => x != null);
            const first = refs[0];
            if (first) {
              const constraintName = `${tableName}_${uc.columns.join("_")}_unique`;
              out.push(sqliteUnique(constraintName).on(first, ...refs.slice(1)));
            }
          }
          return out;
        });
        result[tableName] = table;
      } else {
        result[tableName] = sqliteTable(tableName, columns);
      }
    }
    return result;
  }

  for (const tableName of tableNames) {
    const def = merged.tables[tableName];
    if (!def) continue;

    const logicalName = prefix ? tableName.slice(prefix.length) : tableName;

    const columns: Record<string, PgColumnBuilderBase> = {};
    for (const [key, colDef] of Object.entries(def.columns)) {
      columns[key] = columnDefToDrizzlePg(key, colDef, prefix, logicalName) as PgColumnBuilderBase;
    }

    const uniqueConstraints = def.uniqueConstraints;
    if (uniqueConstraints && uniqueConstraints.length > 0) {
      const table = pgTable(tableName, columns, (t) => {
        const out: ReturnType<ReturnType<typeof unique>["on"]>[] = [];
        for (const uc of uniqueConstraints ?? []) {
          const refs = uc.columns
            .map((colName) => (t as Record<string, PgColumn>)[colName])
            .filter((x): x is PgColumn => x != null);
          const first = refs[0];
          if (first) {
            out.push(unique().on(first, ...refs.slice(1)));
          }
        }
        return out;
      });
      result[tableName] = table;
    } else {
      result[tableName] = pgTable(tableName, columns);
    }
  }

  return result;
}
