import "reflect-metadata";
import { asc, count, eq, inArray } from "drizzle-orm";
import { Inject, Injectable } from "graphql-modules";
import type { SqliteOrm } from "../../db/index.ts";
import { DrizzleSqlite } from "../../infrastructure/database/drizzle-sqlite.token.ts";
import { comments, type CommentRow } from "../../db/schema.ts";
import { Comment } from "../../domain/entities/comment.ts";
import { InternalError } from "../../domain/errors.ts";
import { CommentContent } from "../../domain/value-objects/comment-content.ts";
import { BaseDrizzleRepository } from "./base.repository.ts";
import type { CommentRepository } from "../comment.repository.ts";

/** Drizzle/SQLite adapter for {@link CommentRepository}. Global so the
 * comment module's binding is resolvable across module injectors. */
@Injectable({ global: true })
export class DrizzleCommentRepository
  extends BaseDrizzleRepository
  implements CommentRepository
{
  constructor(@Inject(DrizzleSqlite) orm: SqliteOrm) {
    super(orm);
  }

  async findById(id: string): Promise<Comment | null> {
    const row = await this.db.query.comments.findFirst({
      where: eq(comments.id, id),
    });
    return row ? this.toEntity(row) : null;
  }

  async listByPost(postId: string): Promise<Comment[]> {
    const rows = await this.db
      .select()
      .from(comments)
      .where(eq(comments.postId, postId))
      .orderBy(asc(comments.createdAt));
    return rows.map((row) => this.toEntity(row));
  }

  async listByPosts(postIds: readonly string[]): Promise<Comment[]> {
    if (postIds.length === 0) return [];
    const rows = await this.db
      .select()
      .from(comments)
      .where(inArray(comments.postId, [...postIds]))
      .orderBy(asc(comments.postId), asc(comments.createdAt));
    return rows.map((row) => this.toEntity(row));
  }

  async countByPost(postId: string): Promise<number> {
    const [row] = await this.db
      .select({ value: count() })
      .from(comments)
      .where(eq(comments.postId, postId));
    return row?.value ?? 0;
  }

  async countByPosts(postIds: readonly string[]): Promise<Map<string, number>> {
    if (postIds.length === 0) return new Map();
    const rows = await this.db
      .select({ postId: comments.postId, value: count() })
      .from(comments)
      .where(inArray(comments.postId, [...postIds]))
      .groupBy(comments.postId);
    return new Map(rows.map((row) => [row.postId, row.value]));
  }

  async create(comment: Comment): Promise<Comment> {
    const [row] = await this.db
      .insert(comments)
      .values(this.toRow(comment))
      .returning();
    if (!row) throw new InternalError("The comment could not be created.");
    return this.toEntity(row);
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(comments)
      .where(eq(comments.id, id))
      .returning({ id: comments.id });
    return deleted.length > 0;
  }

  private toRow(comment: Comment): typeof comments.$inferInsert {
    return {
      id: comment.id,
      postId: comment.postId,
      authorId: comment.authorId,
      content: comment.content.toString(),
      createdAt: comment.createdAt,
    };
  }

  private toEntity(row: CommentRow): Comment {
    return new Comment({
      id: row.id,
      postId: row.postId,
      authorId: row.authorId,
      content: new CommentContent(row.content),
      createdAt: row.createdAt,
    });
  }
}
