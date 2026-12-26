import type { Post } from "../domain/entities/post.ts";
import type { Slug } from "../domain/value-objects/slug.ts";

/**
 * Persistence port for posts. Works exclusively with domain entities.
 * Abstract class so it can double as a DI token.
 */
export abstract class PostRepository {
  abstract findById(id: string): Promise<Post | null>;
  abstract findBySlug(slug: string): Promise<Post | null>;
  abstract findOwnerId(id: string): Promise<string | null>;
  abstract existsBySlug(slug: Slug): Promise<boolean>;
  abstract count(): Promise<number>;
  abstract listPublished(): Promise<Post[]>;
  abstract listByAuthor(authorId: string): Promise<Post[]>;
  abstract create(post: Post): Promise<Post>;
  abstract update(post: Post): Promise<Post>;
  abstract delete(id: string): Promise<boolean>;
}
