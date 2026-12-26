import { CommentContent } from "../value-objects/comment-content.ts";

export interface CommentProps {
  id: string;
  postId: string;
  authorId: string;
  content: CommentContent;
  createdAt: Date;
}

/** A reader's response to a published post. */
export class Comment {
  readonly id: string;
  readonly postId: string;
  readonly authorId: string;
  readonly content: CommentContent;
  readonly createdAt: Date;

  constructor(props: CommentProps) {
    this.id = props.id;
    this.postId = props.postId;
    this.authorId = props.authorId;
    this.content = props.content;
    this.createdAt = props.createdAt;
  }

  isAuthoredBy(viewerId: string | null | undefined): boolean {
    return viewerId != null && viewerId === this.authorId;
  }

  /** Deletable by the comment author or by the author of the post. */
  canBeDeletedBy(
    viewerId: string,
    postAuthorId: string | null,
  ): boolean {
    return (
      this.isAuthoredBy(viewerId) ||
      (postAuthorId != null && postAuthorId === viewerId)
    );
  }
}
