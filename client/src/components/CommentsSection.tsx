import { useMutation } from "@apollo/client/react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../lib/auth-client";
import { authErrorMessage, formatRelativeTime } from "../lib/format";
import { AddCommentDocument, DeleteCommentDocument, type PostBySlugQuery } from "../lib/graphql";
import { Avatar } from "./Avatar";
import { MessageCircleIcon, TrashIcon } from "./Icons";

type PostDetail = NonNullable<PostBySlugQuery["post"]>;

interface CommentsSectionProps {
  post: PostDetail;
  onChanged: () => Promise<unknown>;
}

export function CommentsSection({ post, onChanged }: CommentsSectionProps) {
  const { data: session } = useSession();
  const [content, setContent] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [addComment, { loading: submitting }] = useMutation(AddCommentDocument);
  const [deleteComment] = useMutation(DeleteCommentDocument);

  const comments = post.comments;
  const count = comments ? comments.length : post.commentCount;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const trimmed = content.trim();
    if (!trimmed) {
      setFormError("Write a few words before posting.");
      return;
    }
    if (trimmed.length > 2000) {
      setFormError("Comments are limited to 2,000 characters.");
      return;
    }

    try {
      await addComment({ variables: { postId: post.id, content: trimmed } });
      setContent("");
      await onChanged();
    } catch (error) {
      setFormError(authErrorMessage(error, "Your comment could not be posted."));
    }
  }

  async function handleDelete(commentId: string) {
    setListError(null);
    setDeletingId(commentId);
    try {
      await deleteComment({ variables: { id: commentId } });
      await onChanged();
    } catch (error) {
      setListError(authErrorMessage(error, "The comment could not be deleted."));
    } finally {
      setDeletingId(null);
    }
  }

  const signInHref = `/signin?next=${encodeURIComponent(`/posts/${post.slug}`)}`;

  return (
    <section className="comments" aria-labelledby="comments-heading">
      <div className="comments-heading">
        <h2 id="comments-heading">Conversation</h2>
        <span className="comments-count">
          <MessageCircleIcon width={16} height={16} />
          {count} {count === 1 ? "response" : "responses"}
        </span>
      </div>

      {session ? (
        <form className="comment-form" onSubmit={handleSubmit}>
          <div className="comment-form-top">
            <Avatar name={session.user.name} image={session.user.image} size="md" />
            <div className="comment-form-field">
              <label htmlFor="comment-content" className="sr-only">
                Add a comment
              </label>
              <textarea
                id="comment-content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Add something thoughtful…"
                rows={3}
                maxLength={2000}
              />
              {formError && (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              )}
              <div className="comment-form-foot">
                <span className="field-hint">{content.length}/2000</span>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submitting || !content.trim()}
                >
                  {submitting ? "Posting…" : "Post comment"}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="comment-signin">
          <div>
            <strong>Join the conversation</strong>
            <p>Sign in to leave a response and keep track of your own writing.</p>
          </div>
          <div className="comment-signin-actions">
            <Link to={signInHref} className="btn btn-primary btn-sm">
              Sign in to comment
            </Link>
            <Link to="/signup" className="btn btn-secondary btn-sm">
              Create account
            </Link>
          </div>
        </div>
      )}

      {listError && (
        <p className="form-error" role="alert">
          {listError}
        </p>
      )}

      {comments === undefined ? (
        <div className="comments-loading" role="status" aria-live="polite">
          <div className="comment-skeleton">
            <div className="skeleton skeleton--avatar" />
            <div className="comment-skeleton-lines">
              <div className="skeleton skeleton--line skeleton--w30" />
              <div className="skeleton skeleton--text" />
            </div>
          </div>
          <div className="comment-skeleton">
            <div className="skeleton skeleton--avatar" />
            <div className="comment-skeleton-lines">
              <div className="skeleton skeleton--line skeleton--w25" />
              <div className="skeleton skeleton--text skeleton--short" />
            </div>
          </div>
          <span className="sr-only">Loading comments…</span>
        </div>
      ) : comments.length === 0 ? (
        <div className="comments-empty">
          <span className="comments-empty-mark" aria-hidden="true">
            “
          </span>
          <p>No responses yet. Be the first to add something to the conversation.</p>
        </div>
      ) : (
        <ul className="comment-list">
          {comments.map((comment) => (
            <li key={comment.id} className="comment-item">
              <Avatar name={comment.author.name} image={comment.author.image} size="md" />
              <div className="comment-body">
                <div className="comment-meta">
                  <span className="comment-author">{comment.author.name}</span>
                  {comment.author.id === post.author.id && (
                    <span className="chip chip--tiny">Author</span>
                  )}
                  <span className="comment-time">{formatRelativeTime(comment.createdAt)}</span>
                  {comment.viewerCanDelete && (
                    <button
                      type="button"
                      className="comment-delete"
                      onClick={() => void handleDelete(comment.id)}
                      disabled={deletingId === comment.id}
                      aria-label={`Delete comment by ${comment.author.name}`}
                      title="Delete comment"
                    >
                      <TrashIcon width={15} height={15} />
                    </button>
                  )}
                </div>
                <p className="comment-text">{comment.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
