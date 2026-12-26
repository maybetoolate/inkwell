import { Slug } from "../value-objects/slug.ts";
import { PostContent } from "../value-objects/post-content.ts";
import { PostTitle } from "../value-objects/post-title.ts";

export interface PostProps {
  id: string;
  authorId: string;
  title: PostTitle;
  slug: Slug;
  content: PostContent;
  published: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdatePostInput {
  title?: string | null | undefined;
  content?: string | null | undefined;
  published?: boolean | null | undefined;
}

/**
 * Aggregate root for a blog post. It owns everything that is true about a post
 * regardless of how it is stored or exposed: visibility, ownership, derived
 * reading data, and the publish/unpublish rules.
 */
export class Post {
  readonly id: string;
  readonly authorId: string;
  readonly title: PostTitle;
  readonly slug: Slug;
  readonly content: PostContent;
  readonly published: boolean;
  readonly publishedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: PostProps) {
    this.id = props.id;
    this.authorId = props.authorId;
    this.title = props.title;
    this.slug = props.slug;
    this.content = props.content;
    this.published = props.published;
    this.publishedAt = props.publishedAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get excerpt(): string {
    return this.content.excerpt;
  }

  get readingTime(): number {
    return this.content.readingTime;
  }

  isAuthoredBy(viewerId: string | null | undefined): boolean {
    return viewerId != null && viewerId === this.authorId;
  }

  /** Published posts are public; drafts are visible only to their author. */
  isVisibleTo(viewerId: string | null | undefined): boolean {
    return this.published || this.isAuthoredBy(viewerId);
  }

  /**
   * Apply an edit while preserving the publishing rules: the first publish
   * records `publishedAt`, re-publishing keeps the original date, and
   * unpublishing clears it. Returns `null` when no field was provided.
   */
  applyUpdate(input: UpdatePostInput, now: Date): Post | null {
    const { title, content, published } = input;
    if (title == null && content == null && published == null) return null;

    return new Post({
      id: this.id,
      authorId: this.authorId,
      title: title != null ? new PostTitle(title) : this.title,
      slug: this.slug,
      content: content != null ? new PostContent(content) : this.content,
      published: published != null ? published : this.published,
      publishedAt:
        published != null
          ? published
            ? (this.publishedAt ?? now)
            : null
          : this.publishedAt,
      createdAt: this.createdAt,
      updatedAt: now,
    });
  }
}
