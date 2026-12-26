import "reflect-metadata";
import { Injectable } from "graphql-modules";
import { Post, type UpdatePostInput } from "../domain/entities/post.ts";
import { ForbiddenError, NotFoundError, ValidationError } from "../domain/errors.ts";
import { PostContent } from "../domain/value-objects/post-content.ts";
import { PostTitle } from "../domain/value-objects/post-title.ts";
import { Slug } from "../domain/value-objects/slug.ts";
import { PostRepository } from "../repositories/post.repository.ts";
import { Clock, IdGenerator, Logger } from "./ports.ts";

export interface CreatePostInput {
  title: string;
  content: string;
  published?: boolean | null | undefined;
}

/**
 * DI token and contract for the post use cases. The container supplies the
 * concrete implementation; GraphQL modules inject this class as their token.
 */
export abstract class PostService {
  abstract listPublished(): Promise<Post[]>;
  abstract listByAuthor(authorId: string): Promise<Post[]>;
  abstract getVisibleBySlug(slug: string, viewerId?: string | null): Promise<Post | null>;
  abstract create(authorId: string, input: CreatePostInput): Promise<Post>;
  abstract update(actorId: string, postId: string, input: UpdatePostInput): Promise<Post>;
  abstract delete(actorId: string, postId: string): Promise<boolean>;
}

/** Use cases for writing, editing, publishing and reading posts. */
@Injectable()
export class DefaultPostService extends PostService {
  private readonly posts: PostRepository;
  private readonly clock: Clock;
  private readonly ids: IdGenerator;
  private readonly logger: Logger;

  constructor(posts: PostRepository, clock: Clock, ids: IdGenerator, logger: Logger) {
    super();
    this.posts = posts;
    this.clock = clock;
    this.ids = ids;
    this.logger = logger;
  }

  override async listPublished(): Promise<Post[]> {
    const posts = await this.posts.listPublished();
    this.logger.debug("Listed published posts", { count: posts.length });
    return posts;
  }

  override async listByAuthor(authorId: string): Promise<Post[]> {
    const posts = await this.posts.listByAuthor(authorId);
    this.logger.debug("Listed posts by author", {
      authorId,
      count: posts.length,
    });
    return posts;
  }

  /** The visibility rule lives on the Post entity; the service just loads it. */
  override async getVisibleBySlug(
    slug: string,
    viewerId?: string | null,
  ): Promise<Post | null> {
    const post = await this.posts.findBySlug(slug);
    const visible = post !== null && post.isVisibleTo(viewerId);
    this.logger.debug("Resolved post visibility", {
      slug,
      viewerId: viewerId ?? null,
      postId: post?.id ?? null,
      visible,
    });
    if (!post || !visible) return null;
    return post;
  }

  override async create(authorId: string, input: CreatePostInput): Promise<Post> {
    const title = new PostTitle(input.title);
    const content = new PostContent(input.content);
    const published = input.published ?? false;
    const now = this.clock.now();

    const post = new Post({
      id: this.ids.generate(),
      authorId,
      title,
      slug: await this.uniqueSlug(title),
      content,
      published,
      publishedAt: published ? now : null,
      createdAt: now,
      updatedAt: now,
    });

    const saved = await this.posts.create(post);
    this.logger.debug("Created post", {
      postId: saved.id,
      authorId,
      slug: saved.slug.toString(),
      published: saved.published,
    });
    return saved;
  }

  override async update(
    actorId: string,
    postId: string,
    input: UpdatePostInput,
  ): Promise<Post> {
    const post = await this.posts.findById(postId);
    if (!post) throw new NotFoundError("That post does not exist.");
    if (!post.isAuthoredBy(actorId)) {
      throw new ForbiddenError("You can only edit your own posts.");
    }

    const updated = post.applyUpdate(input, this.clock.now());
    if (!updated) {
      throw new ValidationError("Provide at least one field to update.");
    }
    const saved = await this.posts.update(updated);
    this.logger.debug("Updated post", {
      postId: saved.id,
      actorId,
      slug: saved.slug.toString(),
      published: saved.published,
    });
    return saved;
  }

  override async delete(actorId: string, postId: string): Promise<boolean> {
    const post = await this.posts.findById(postId);
    if (!post) throw new NotFoundError("That post does not exist.");
    if (!post.isAuthoredBy(actorId)) {
      throw new ForbiddenError("You can only delete your own posts.");
    }
    const deleted = await this.posts.delete(post.id);
    this.logger.debug("Deleted post", {
      postId: post.id,
      actorId,
      deleted,
    });
    return deleted;
  }

  private async uniqueSlug(title: PostTitle): Promise<Slug> {
    const base = Slug.fromTitle(title.toString());
    let candidate = base;
    let suffix = 2;

    while (await this.posts.existsBySlug(candidate)) {
      candidate = base.withSuffix(suffix);
      suffix += 1;
    }
    return candidate;
  }
}
