import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { Injectable } from "graphql-modules";
import type { IdGenerator } from "../services/ports.ts";

/** Production id generator using cryptographically random UUIDs. */
@Injectable()
export class CryptoIdGenerator implements IdGenerator {
  generate(): string {
    return randomUUID();
  }
}
