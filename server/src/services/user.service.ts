import type { User } from "../domain/entities/user.ts";
import { NotFoundError } from "../domain/errors.ts";
import type { UserRepository } from "../repositories/user.repository.ts";
import type { Logger } from "./ports.ts";

/** Read-side user lookups used when resolving authors and the current user. */
export class UserService {
  private readonly users: UserRepository;
  private readonly logger: Logger;

  constructor(users: UserRepository, logger: Logger) {
    this.users = users;
    this.logger = logger;
  }

  async getById(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) {
      this.logger.debug("User not found", { userId: id });
      throw new NotFoundError("The author of this content no longer exists.");
    }
    this.logger.debug("Loaded user", { userId: user.id });
    return user;
  }

  /** Load many users at once, preserving key order; missing ids are null. */
  async getByIds(ids: readonly string[]): Promise<(User | null)[]> {
    if (ids.length === 0) return [];
    const users = await this.users.findByIds(ids);
    const byId = new Map(users.map((user) => [user.id, user]));
    this.logger.debug("Loaded users", {
      requested: ids.length,
      found: users.length,
    });
    return ids.map((id) => byId.get(id) ?? null);
  }
}
