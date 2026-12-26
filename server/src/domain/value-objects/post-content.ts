import { TextValueObject } from "./text-value-object.ts";

/** A validated post body (20–50,000 characters) with derived reading data. */
export class PostContent extends TextValueObject {
  static readonly MIN_LENGTH = 20;
  static readonly MAX_LENGTH = 50_000;
  static readonly EXCERPT_LENGTH = 180;
  static readonly WORDS_PER_MINUTE = 200;

  constructor(raw: string) {
    super(raw, "Content", PostContent.MIN_LENGTH, PostContent.MAX_LENGTH);
  }

  get wordCount(): number {
    return this.toString()
      .split(/\s+/)
      .filter(Boolean).length;
  }

  /** First ~180 characters, collapsed to one line and cut on a word boundary. */
  get excerpt(): string {
    const clean = this.toString().replace(/\s+/g, " ");
    if (clean.length <= PostContent.EXCERPT_LENGTH) return clean;

    const cut = clean.slice(0, PostContent.EXCERPT_LENGTH);
    const lastSpace = cut.lastIndexOf(" ");
    const end =
      lastSpace > PostContent.EXCERPT_LENGTH - 60
        ? lastSpace
        : PostContent.EXCERPT_LENGTH;
    return `${cut.slice(0, end).trimEnd()}…`;
  }

  get readingTime(): number {
    return Math.max(
      1,
      Math.ceil(this.wordCount / PostContent.WORDS_PER_MINUTE),
    );
  }
}
