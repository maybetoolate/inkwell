import DataLoader from "dataloader";
import type { Comment } from "../domain/entities/comment.ts";
import type { User } from "../domain/entities/user.ts";
import { NotFoundError } from "../domain/errors.ts";
import type { CommentService } from "../services/comment.service.ts";
import type { UserService } from "../services/user.service.ts";

/** Per-request DataLoader instances injected into the GraphQL context. */
export interface GraphQLLoaders {
  users: DataLoader<string, User>;
  commentsByPost: DataLoader<string, Comment[]>;
  commentCountByPost: DataLoader<string, number>;
}

export function createUserLoader(users: UserService): DataLoader<string, User> {
  return new DataLoader<string, User>(async (ids) => {
    const found = await users.getByIds(ids);
    return found.map(
      (user) =>
        user ?? new NotFoundError("The author of this content no longer exists."),
    );
  });
}

export function createCommentsByPostLoader(
  comments: CommentService,
): DataLoader<string, Comment[]> {
  return new DataLoader<string, Comment[]>(async (postIds) => {
    const grouped = await comments.listByPosts(postIds);
    return postIds.map((postId) => grouped.get(postId) ?? []);
  });
}

export function createCommentCountByPostLoader(
  comments: CommentService,
): DataLoader<string, number> {
  return new DataLoader<string, number>(async (postIds) => {
    const counts = await comments.countByPosts(postIds);
    return postIds.map((postId) => counts.get(postId) ?? 0);
  });
}
