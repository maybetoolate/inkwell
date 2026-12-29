import "reflect-metadata";
import { Inject, Injectable } from "graphql-modules";
import { eq, inArray } from "drizzle-orm";
import type { SqliteOrm } from "../../db/index.ts";
import { user, type UserRow } from "../../db/schema.ts";
import { DrizzleSqlite } from "../../infrastructure/database/drizzle-sqlite.token.ts";
import { User } from "../../domain/entities/user.ts";
import { BaseDrizzleRepository } from "./base.repository.ts";
import type { UserRepository } from "../user.repository.ts";

/** Drizzle/SQLite adapter for {@link UserRepository}. */
@Injectable()
export class DrizzleUserRepository extends BaseDrizzleRepository implements UserRepository {
  constructor(@Inject(DrizzleSqlite) db: SqliteOrm) {
    super(db);
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.db.query.user.findFirst({
      where: eq(user.id, id),
    });
    return row ? this.toEntity(row) : null;
  }

  async findByIds(ids: readonly string[]): Promise<User[]> {
    if (ids.length === 0) return [];
    const rows = await this.db
      .select()
      .from(user)
      .where(inArray(user.id, [...ids]));
    return rows.map((row) => this.toEntity(row));
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.query.user.findFirst({
      where: eq(user.email, email),
    });
    return row ? this.toEntity(row) : null;
  }

  private toEntity(row: UserRow): User {
    return new User({
      id: row.id,
      name: row.name,
      email: row.email,
      emailVerified: row.emailVerified,
      image: row.image,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
