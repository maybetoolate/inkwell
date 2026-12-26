import { ValidationError } from "../errors.ts";

function pluralize(word: string, count: number): string {
  return count === 1 ? word : `${word}s`;
}

/**
 * Base class for trimmed, length-constrained text values. Subclasses declare
 * the field name and bounds, so every value object validates itself once at
 * construction and is trusted everywhere else.
 */
export abstract class TextValueObject {
  private readonly text: string;

  protected constructor(raw: string, field: string, min: number, max: number) {
    const normalized = raw.trim();
    if (normalized.length < min) {
      throw new ValidationError(
        `${field} must be at least ${min} ${pluralize("character", min)} long.`,
      );
    }
    if (normalized.length > max) {
      throw new ValidationError(
        `${field} must be at most ${max} ${pluralize("character", max)} long.`,
      );
    }
    this.text = normalized;
  }

  equals(other: unknown): boolean {
    return (
      other instanceof TextValueObject && other.toString() === this.toString()
    );
  }

  toString(): string {
    return this.text;
  }
}
