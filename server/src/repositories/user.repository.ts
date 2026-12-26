import type { User } from "../domain/entities/user.ts";

/** Persistence port for users. Implementations translate storage rows to entities. */
export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByIds(ids: readonly string[]): Promise<User[]>;
  findByEmail(email: string): Promise<User | null>;
}
