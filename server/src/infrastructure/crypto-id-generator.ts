import { randomUUID } from "node:crypto";
import type { IdGenerator } from "../services/ports.ts";

/** Production id generator using cryptographically random UUIDs. */
export class CryptoIdGenerator implements IdGenerator {
  generate(): string {
    return randomUUID();
  }
}
