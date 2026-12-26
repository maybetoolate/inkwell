/** A URL-safe post identifier. Always non-empty. */
export class Slug {
  static readonly MAX_LENGTH = 64;
  private readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  /** Build a slug from a title, falling back to "post" when nothing is left. */
  static fromTitle(title: string): Slug {
    const slug = title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, Slug.MAX_LENGTH)
      .replace(/-+$/g, "");

    return new Slug(slug || "post");
  }

  /** Rehydrate a slug that was already validated and stored. */
  static fromPersisted(value: string): Slug {
    return new Slug(value);
  }

  /** Derive a collision-free variant such as `my-title-2`. */
  withSuffix(suffix: number): Slug {
    return new Slug(`${this.value}-${suffix}`);
  }

  equals(other: unknown): boolean {
    return other instanceof Slug && other.value === this.value;
  }

  toString(): string {
    return this.value;
  }
}
