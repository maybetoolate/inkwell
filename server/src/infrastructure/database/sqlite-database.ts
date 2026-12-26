import type { Database } from "../../db/database.ts";
import {
  openSqliteConnection,
  resolveDatabaseFile,
  type SqliteConnection,
  type SqliteOrm,
} from "../../db/index.ts";
import { DrizzleCommentRepository } from "../../repositories/drizzle/drizzle-comment.repository.ts";
import { DrizzlePostRepository } from "../../repositories/drizzle/drizzle-post.repository.ts";
import { DrizzleSessionRepository } from "../../repositories/drizzle/drizzle-session.repository.ts";
import { DrizzleUserRepository } from "../../repositories/drizzle/drizzle-user.repository.ts";
import type { Repositories } from "../../repositories/repositories.ts";

/**
 * SQLite implementation of the {@link Database} port, backed by
 * better-sqlite3 and Drizzle. It is the only place that knows which concrete
 * repository adapters a SQLite backend uses.
 */
export class SqliteDatabase implements Database {
  readonly location: string;
  readonly repositories: Repositories;

  private readonly connection: SqliteConnection;

  constructor(file: string = resolveDatabaseFile()) {
    this.connection = openSqliteConnection(file);
    this.location = this.connection.location;
    this.repositories = {
      users: new DrizzleUserRepository(this.connection.orm),
      sessions: new DrizzleSessionRepository(this.connection.orm),
      posts: new DrizzlePostRepository(this.connection.orm),
      comments: new DrizzleCommentRepository(this.connection.orm),
    };
  }

  /** Drizzle instance for infrastructure that needs the ORM (Better Auth). */
  get orm(): SqliteOrm {
    return this.connection.orm;
  }

  async migrate(): Promise<void> {
    this.connection.migrate();
  }

  async close(): Promise<void> {
    this.connection.close();
  }
}
