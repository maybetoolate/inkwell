import "reflect-metadata";
import { Injectable } from "graphql-modules";
import { randomUUID } from "node:crypto";
import type { IdGenerator } from "../services/ports.ts";

/** Production id generator using cryptographically random UUIDs. */
@Injectable({ global: true })
export class CryptoIdGenerator implements IdGenerator {
  generate(): string {
    return randomUUID();
  }
}
