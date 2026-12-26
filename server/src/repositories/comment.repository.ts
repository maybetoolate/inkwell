import type { Comment } from "../domain/entities/comment.ts";

/**
 * Persistence port for comments. Works exclusively with domain entities.
 * Abstract class so it can double as a DI token.
 */
export abstract class CommentRepository {
  abstract findById(id: string): Promise<Comment | null>;
  abstract listByPost(postId: string): Promise<Comment[]>;
  abstract listByPosts(postIds: readonly string[]): Promise<Comment[]>;
  abstract countByPost(postId: string): Promise<number>;
  abstract countByPosts(postIds: readonly string[]): Promise<Map<string, number>>;
  abstract create(comment: Comment): Promise<Comment>;
  abstract delete(id: string): Promise<boolean>;
}
