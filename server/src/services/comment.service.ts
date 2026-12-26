import "reflect-metadata";
import { Injectable } from "graphql-modules";
import { Comment } from "../domain/entities/comment.ts";
import { ForbiddenError, NotFoundError } from "../domain/errors.ts";
import { CommentContent } from "../domain/value-objects/comment-content.ts";
import { CommentRepository } from "../repositories/comment.repository.ts";
import { PostRepository } from "../repositories/post.repository.ts";
import { Clock, IdGenerator, Logger } from "./ports.ts";

/**
 * DI token and contract for the comment use cases. The container supplies the
 * concrete implementation; GraphQL modules inject this class as their token.
 */
export abstract class CommentService {
  abstract listByPost(postId: string): Promise<Comment[]>;
  abstract listByPosts(postIds: readonly string[]): Promise<Map<string, Comment[]>>;
  abstract countByPost(postId: string): Promise<number>;
  abstract countByPosts(postIds: readonly string[]): Promise<Map<string, number>>;
  abstract add(authorId: string, postId: string, rawContent: string): Promise<Comment>;
  abstract canDelete(viewerId: string, comment: Comment): Promise<boolean>;
  abstract delete(viewerId: string, commentId: string): Promise<boolean>;
}

/** Use cases for reading, adding and removing comments. */
@Injectable()
export class DefaultCommentService extends CommentService {
  private readonly comments: CommentRepository;
  private readonly posts: PostRepository;
  private readonly clock: Clock;
  private readonly ids: IdGenerator;
  private readonly logger: Logger;

  constructor(
    comments: CommentRepository,
    posts: PostRepository,
    clock: Clock,
    ids: IdGenerator,
    logger: Logger,
  ) {
    super();
    this.comments = comments;
    this.posts = posts;
    this.clock = clock;
    this.ids = ids;
    this.logger = logger;
  }

  override async listByPost(postId: string): Promise<Comment[]> {
    const comments = await this.comments.listByPost(postId);
    this.logger.debug("Listed comments for post", {
      postId,
      count: comments.length,
    });
    return comments;
  }

  /** Load comments for many posts at once, grouped by post id. */
  override async listByPosts(
    postIds: readonly string[],
  ): Promise<Map<string, Comment[]>> {
    const uniqueIds = [...new Set(postIds)];
    const comments = await this.comments.listByPosts(uniqueIds);
    const grouped = new Map<string, Comment[]>(
      uniqueIds.map((postId) => [postId, []]),
    );
    for (const comment of comments) {
      grouped.get(comment.postId)?.push(comment);
    }
    this.logger.debug("Listed comments for posts", {
      postIds: uniqueIds.length,
      count: comments.length,
    });
    return grouped;
  }

  override async countByPost(postId: string): Promise<number> {
    const count = await this.comments.countByPost(postId);
    this.logger.debug("Counted comments for post", { postId, count });
    return count;
  }

  /** Count comments for many posts at once, keyed by post id. */
  override async countByPosts(
    postIds: readonly string[],
  ): Promise<Map<string, number>> {
    const uniqueIds = [...new Set(postIds)];
    const counts = await this.comments.countByPosts(uniqueIds);
    let total = 0;
    for (const value of counts.values()) total += value;
    this.logger.debug("Counted comments for posts", {
      postIds: uniqueIds.length,
      count: total,
    });
    return counts;
  }

  override async add(
    authorId: string,
    postId: string,
    rawContent: string,
  ): Promise<Comment> {
    const content = new CommentContent(rawContent);
    const post = await this.posts.findById(postId);
    if (!post || !post.published) {
      throw new NotFoundError("That post does not exist.");
    }

    const comment = new Comment({
      id: this.ids.generate(),
      postId: post.id,
      authorId,
      content,
      createdAt: this.clock.now(),
    });
    const saved = await this.comments.create(comment);
    this.logger.debug("Added comment", {
      commentId: saved.id,
      postId,
      authorId,
    });
    return saved;
  }

  /** A comment can be removed by its author or by the author of the post. */
  override async canDelete(viewerId: string, comment: Comment): Promise<boolean> {
    if (comment.isAuthoredBy(viewerId)) return true;
    const postAuthorId = await this.posts.findOwnerId(comment.postId);
    return comment.canBeDeletedBy(viewerId, postAuthorId);
  }

  override async delete(viewerId: string, commentId: string): Promise<boolean> {
    const comment = await this.comments.findById(commentId);
    if (!comment) throw new NotFoundError("That comment does not exist.");
    if (!(await this.canDelete(viewerId, comment))) {
      throw new ForbiddenError(
        "You can only delete your own comments or comments on your posts.",
      );
    }
    const deleted = await this.comments.delete(comment.id);
    this.logger.debug("Deleted comment", {
      commentId: comment.id,
      postId: comment.postId,
      viewerId,
      deleted,
    });
    return deleted;
  }
}
