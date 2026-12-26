import type { SqliteOrm } from "../../db/index.ts";

/** Shared plumbing for Drizzle-backed repository adapters. */
export abstract class BaseDrizzleRepository {
  protected readonly db: SqliteOrm;

  protected constructor(db: SqliteOrm) {
    this.db = db;
  }
}
