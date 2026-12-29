import type { Database } from "./db/database.ts";
import { CryptoIdGenerator } from "./infrastructure/crypto-id-generator.ts";
import { SystemClock } from "./infrastructure/system-clock.ts";
import type { Repositories } from "./repositories/repositories.ts";
import { DefaultCommentService, type CommentService } from "./services/comment.service.ts";
import {
  NOOP_LOGGER,
  type Clock,
  type IdGenerator,
  type Logger,
  type UserRegistrar,
} from "./services/ports.ts";
import { DefaultPostService, type PostService } from "./services/post.service.ts";
import { SeedService } from "./services/seed.service.ts";
import { ServiceEnvironment } from "./services/service-base.ts";
import { UserService } from "./services/user.service.ts";

interface Services {
  users: UserService;
  posts: PostService;
  comments: CommentService;
  seed: SeedService;
}

export interface Container {
  repositories: Repositories;
  services: Services;
  clock: Clock;
  ids: IdGenerator;
  logger: Logger;
}

/**
 * Required collaborators and optional overrides. `registrar` comes from the
 * auth adapter (Better Auth in production, a fake in tests); the database
 * supplies every repository unless an override is passed.
 */
export interface ContainerOptions {
  registrar: UserRegistrar;
  clock?: Clock;
  ids?: IdGenerator;
  logger?: Logger;
  repositories?: Partial<Repositories>;
}

/**
 * Application container. It depends only on the Database port and repository
 * interfaces, never on Drizzle or SQLite, so any backend can be injected.
 */
export function createContainer(database: Database, options: ContainerOptions): Container {
  const clock = options.clock ?? new SystemClock();
  const ids = options.ids ?? new CryptoIdGenerator();
  const logger = options.logger ?? NOOP_LOGGER;
  const environment = new ServiceEnvironment(clock, ids, logger);

  const repositories: Repositories = {
    users: options.repositories?.users ?? database.repositories.users,
    sessions: options.repositories?.sessions ?? database.repositories.sessions,
    posts: options.repositories?.posts ?? database.repositories.posts,
    comments: options.repositories?.comments ?? database.repositories.comments,
  };

  return {
    repositories,
    clock,
    ids,
    logger,
    services: {
      users: new UserService(repositories.users, environment),
      posts: new DefaultPostService(repositories.posts, environment),
      comments: new DefaultCommentService(repositories.comments, repositories.posts, environment),
      seed: new SeedService({
        ...repositories,
        registrar: options.registrar,
        clock,
        ids,
        logger,
      }),
    },
  };
}
