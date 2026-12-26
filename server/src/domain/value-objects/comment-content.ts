import { TextValueObject } from "./text-value-object.ts";

/** A validated comment body (1–2,000 characters, trimmed). */
export class CommentContent extends TextValueObject {
  static readonly MIN_LENGTH = 1;
  static readonly MAX_LENGTH = 2_000;

  constructor(raw: string) {
    super(
      raw,
      "Comment",
      CommentContent.MIN_LENGTH,
      CommentContent.MAX_LENGTH,
    );
  }
}
