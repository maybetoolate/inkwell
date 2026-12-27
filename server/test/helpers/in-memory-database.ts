import type { Comment } from "../../src/domain/entities/comment.ts";
import type { Post } from "../../src/domain/entities/post.ts";
import type { User } from "../../src/domain/entities/user.ts";
import type { Database } from "../../src/db/database.ts";
import type { Repositories } from "../../src/repositories/repositories.ts";

export interface InMemoryDatabase extends Database {
  insertUser(user: User): void;
  insertPost(post: Post): void;
  insertComment(comment: Comment): void;
  storedPosts(): Post[];
  storedComments(): Comment[];
}

const byPublishedAtDesc = (left: Post, right: Post): number =>
  (right.publishedAt?.getTime() ?? 0) - (left.publishedAt?.getTime() ?? 0) ||
  right.createdAt.getTime() - left.createdAt.getTime();

/**
 * In-memory implementation of the Database port for tests. Repositories keep
 * the same ordering and bulk-query behaviour as the Drizzle adapters.
 */
export function createInMemoryDatabase(
  overrides: Partial<Repositories> = {},
): InMemoryDatabase {
  const users = new Map<string, User>();
  const posts = new Map<string, Post>();
  const comments = new Map<string, Comment>();

  const repositories: Repositories = {
    users: {
      findById: async (id) => users.get(id) ?? null,
      findByIds: async (ids) => {
        const unique = [...new Set(ids)];
        return unique.flatMap((id) => {
          const user = users.get(id);
          return user ? [user] : [];
        });
      },
      findByEmail: async (email) =>
        [...users.values()].find((user) => user.email === email) ?? null,
    },
    sessions: {
      deleteAll: async () => undefined,
    },
    posts: {
      findById: async (id) => posts.get(id) ?? null,
      findBySlug: async (slug) =>
        [...posts.values()].find((post) => post.slug.toString() === slug) ?? null,
      findOwnerId: async (id) => posts.get(id)?.authorId ?? null,
      existsBySlug: async (slug) =>
        [...posts.values()].some((post) => post.slug.equals(slug)),
      count: async () => posts.size,
      listPublished: async () =>
        [...posts.values()].filter((post) => post.published).sort(byPublishedAtDesc),
      listByAuthor: async (authorId) =>
        [...posts.values()]
          .filter((post) => post.authorId === authorId)
          .sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime()),
      create: async (post) => {
        posts.set(post.id, post);
        return post;
      },
      update: async (post) => {
        posts.set(post.id, post);
        return post;
      },
      delete: async (id) => posts.delete(id),
    },
    comments: {
      findById: async (id) => comments.get(id) ?? null,
      listByPost: async (postId) =>
        [...comments.values()]
          .filter((comment) => comment.postId === postId)
          .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime()),
      listByPosts: async (postIds) => {
        const wanted = new Set(postIds);
        return [...comments.values()]
          .filter((comment) => wanted.has(comment.postId))
          .sort(
            (left, right) =>
              left.postId.localeCompare(right.postId) ||
              left.createdAt.getTime() - right.createdAt.getTime(),
          );
      },
      countByPost: async (postId) =>
        [...comments.values()].filter((comment) => comment.postId === postId).length,
      countByPosts: async (postIds) => {
        const wanted = new Set(postIds);
        const counts = new Map<string, number>();
        for (const comment of comments.values()) {
          if (!wanted.has(comment.postId)) continue;
          counts.set(comment.postId, (counts.get(comment.postId) ?? 0) + 1);
        }
        return counts;
      },
      create: async (comment) => {
        comments.set(comment.id, comment);
        return comment;
      },
      delete: async (id) => comments.delete(id),
    },
    ...overrides,
  };

  return {
    location: ":memory:",
    repositories,
    migrate: async () => undefined,
    close: async () => undefined,
    insertUser: (user) => {
      users.set(user.id, user);
    },
    insertPost: (post) => {
      posts.set(post.id, post);
    },
    insertComment: (comment) => {
      comments.set(comment.id, comment);
    },
    storedPosts: () => [...posts.values()],
    storedComments: () => [...comments.values()],
  };
}
