import type { CommentRepository } from "./comment.repository.ts";
import type { PostRepository } from "./post.repository.ts";
import type { SessionRepository } from "./session.repository.ts";
import type { UserRepository } from "./user.repository.ts";

/** The full set of persistence ports a database backend must provide. */
export interface Repositories {
  users: UserRepository;
  sessions: SessionRepository;
  posts: PostRepository;
  comments: CommentRepository;
}
