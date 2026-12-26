import type { SqliteOrm } from "../../db/index.ts";
import { session } from "../../db/schema.ts";
import { BaseDrizzleRepository } from "./base.repository.ts";
import type { SessionRepository } from "../session.repository.ts";

/** Drizzle/SQLite adapter for {@link SessionRepository}. */
export class DrizzleSessionRepository
  extends BaseDrizzleRepository
  implements SessionRepository
{
  constructor(db: SqliteOrm) {
    super(db);
  }

  async deleteAll(): Promise<void> {
    await this.db.delete(session);
  }
}
