import "reflect-metadata";
import { count, desc, eq } from "drizzle-orm";
import { Inject, Injectable } from "graphql-modules";
import type { SqliteOrm } from "../../db/index.ts";
import { DrizzleSqlite } from "../../infrastructure/database/drizzle-sqlite.token.ts";
import { posts, type PostRow } from "../../db/schema.ts";
import { Post } from "../../domain/entities/post.ts";
import { InternalError } from "../../domain/errors.ts";
import { Slug } from "../../domain/value-objects/slug.ts";
import { PostContent } from "../../domain/value-objects/post-content.ts";
import { PostTitle } from "../../domain/value-objects/post-title.ts";
import { BaseDrizzleRepository } from "./base.repository.ts";
import type { PostRepository } from "../post.repository.ts";

/** Drizzle/SQLite adapter for {@link PostRepository}. Global so modules that
 * depend on posts (e.g. comments) resolve the same binding from postModule. */
@Injectable({ global: true })
export class DrizzlePostRepository
  extends BaseDrizzleRepository
  implements PostRepository
{
  constructor(@Inject(DrizzleSqlite) orm: SqliteOrm) {
    super(orm);
  }

  async findById(id: string): Promise<Post | null> {
    const row = await this.db.query.posts.findFirst({
      where: eq(posts.id, id),
    });
    return row ? this.toEntity(row) : null;
  }

  async findBySlug(slug: string): Promise<Post | null> {
    const row = await this.db.query.posts.findFirst({
      where: eq(posts.slug, slug),
    });
    return row ? this.toEntity(row) : null;
  }

  async findOwnerId(id: string): Promise<string | null> {
    const row = await this.db.query.posts.findFirst({
      where: eq(posts.id, id),
      columns: { authorId: true },
    });
    return row?.authorId ?? null;
  }

  async existsBySlug(slug: Slug): Promise<boolean> {
    const row = await this.db.query.posts.findFirst({
      where: eq(posts.slug, slug.toString()),
      columns: { id: true },
    });
    return row !== undefined;
  }

  async count(): Promise<number> {
    const [row] = await this.db.select({ value: count() }).from(posts);
    return row?.value ?? 0;
  }

  async listPublished(): Promise<Post[]> {
    const rows = await this.db
      .select()
      .from(posts)
      .where(eq(posts.published, true))
      .orderBy(desc(posts.publishedAt), desc(posts.createdAt));
    return rows.map((row) => this.toEntity(row));
  }

  async listByAuthor(authorId: string): Promise<Post[]> {
    const rows = await this.db
      .select()
      .from(posts)
      .where(eq(posts.authorId, authorId))
      .orderBy(desc(posts.updatedAt));
    return rows.map((row) => this.toEntity(row));
  }

  async create(post: Post): Promise<Post> {
    const [row] = await this.db
      .insert(posts)
      .values(this.toRow(post))
      .returning();
    if (!row) throw new InternalError("The post could not be created.");
    return this.toEntity(row);
  }

  async update(post: Post): Promise<Post> {
    const [row] = await this.db
      .update(posts)
      .set(this.toRow(post))
      .where(eq(posts.id, post.id))
      .returning();
    if (!row) throw new InternalError("The post could not be updated.");
    return this.toEntity(row);
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(posts)
      .where(eq(posts.id, id))
      .returning({ id: posts.id });
    return deleted.length > 0;
  }

  private toRow(post: Post): typeof posts.$inferInsert {
    return {
      id: post.id,
      authorId: post.authorId,
      title: post.title.toString(),
      slug: post.slug.toString(),
      content: post.content.toString(),
      published: post.published,
      publishedAt: post.publishedAt,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }

  private toEntity(row: PostRow): Post {
    return new Post({
      id: row.id,
      authorId: row.authorId,
      title: new PostTitle(row.title),
      slug: Slug.fromPersisted(row.slug),
      content: new PostContent(row.content),
      published: row.published,
      publishedAt: row.publishedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
