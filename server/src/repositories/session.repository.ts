/** Persistence port for auth sessions. */
export interface SessionRepository {
  deleteAll(): Promise<void>;
}
