import { TextValueObject } from "./text-value-object.ts";

/** A validated post title (3–120 characters, trimmed). */
export class PostTitle extends TextValueObject {
  static readonly MIN_LENGTH = 3;
  static readonly MAX_LENGTH = 120;

  constructor(raw: string) {
    super(raw, "Title", PostTitle.MIN_LENGTH, PostTitle.MAX_LENGTH);
  }
}
