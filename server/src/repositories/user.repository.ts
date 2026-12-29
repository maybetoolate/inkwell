import type { User } from "../domain/entities/user.ts";

/**
 * Persistence port for users. Implementations translate storage rows to
 * entities. Abstract class so it can double as a DI token.
 */
export abstract class UserRepository {
  abstract findById(id: string): Promise<User | null>;
  abstract findByIds(ids: readonly string[]): Promise<User[]>;
  abstract findByEmail(email: string): Promise<User | null>;
}
