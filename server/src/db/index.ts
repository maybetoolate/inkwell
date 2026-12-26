import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as schema from "./schema.ts";

/** Drizzle ORM instance bound to the SQLite schema. */
export type SqliteOrm = BetterSQLite3Database<typeof schema>;

/** Resolve DATABASE_FILE / DATABASE_URL to an absolute path. */
export function resolveDatabaseFile(): string {
  const configured =
    process.env.DATABASE_FILE ?? process.env.DATABASE_URL?.replace(/^file:/, "");

  if (!configured) {
    return fileURLToPath(new URL("../../data/blog.db", import.meta.url));
  }

  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));

export interface SqliteConnection {
  readonly location: string;
  readonly orm: SqliteOrm;
  migrate(): void;
  close(): void;
}

/** Open and configure a SQLite connection (WAL + foreign keys). */
export function openSqliteConnection(file: string): SqliteConnection {
  mkdirSync(path.dirname(file), { recursive: true });

  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  const orm = drizzle(sqlite, { schema });

  return {
    location: file,
    orm,
    migrate() {
      migrate(orm, { migrationsFolder });
    },
    close() {
      sqlite.close();
    },
  };
}
