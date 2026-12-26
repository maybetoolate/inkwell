import { InjectionToken } from "graphql-modules";
import type { SqliteOrm } from "../../db/index.ts";

/** DI token for the runtime-owned Drizzle SQLite connection handle. */
export const DrizzleSqlite = new InjectionToken<SqliteOrm>("DrizzleSqlite");
