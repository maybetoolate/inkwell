import { useMutation, useQuery } from "@apollo/client/react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { ConfirmDialog } from "../components/ConfirmDialog";
import {
  ArrowLeftIcon,
  ClockIcon,
  MessageCircleIcon,
  PenIcon,
  TrashIcon,
} from "../components/Icons";
import { PostCover } from "../components/PostCover";
import { ErrorState } from "../components/StatePanels";
import { apolloClient } from "../lib/apollo";
import { useSession } from "../lib/auth-client";
import {
  AddCommentDocument,
  DeleteCommentDocument,
  DeletePostDocument,
  PostBySlugDocument,
  type PostBySlugQuery,
} from "../lib/graphql";
import {
  authErrorMessage,
  formatDate,
  formatRelativeTime,
  paragraphsOf,
} from "../lib/format";

type PostDetail = NonNullable<PostBySlugQuery["post"]>;

function PostSkeleton() {
  return (
    <div className="article-skeleton" role="status" aria-label="Loading story">
      <div className="skeleton skeleton--line skeleton--w40" />
      <div className="skeleton skeleton--title" />
      <div className="skeleton skeleton--title skeleton--short" />
      <div className="skeleton skeleton--line skeleton--w60" />
      <div className="skeleton skeleton--cover" />
      <div className="skeleton skeleton--text" />
      <div className="skeleton skeleton--text" />
      <div className="skeleton skeleton--text skeleton--short" />
    </div>
  );
}

interface CommentsSectionProps {
  post: PostDetail;
  onChanged: () => Promise<unknown>;
}

function CommentsSection({ post, onChanged }: CommentsSectionProps) {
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

export function PostPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, loading, error, refetch } = useQuery(PostBySlugDocument, {
    variables: { slug },
    fetchPolicy: "cache-and-network",
  });

  const [deletePost, { loading: deleting }] = useMutation(DeletePostDocument);

  const post = data?.post;

  async function handleDeletePost() {
    if (!post) return;
    setDeleteError(null);
    try {
      await deletePost({ variables: { id: post.id } });
      await apolloClient.clearStore();
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setDeleteError(authErrorMessage(error, "The post could not be deleted."));
      setConfirmOpen(false);
    }
  }

  if (loading && !data) {
    return (
      <main className="container page article-page">
        <PostSkeleton />
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="container page article-page">
        <ErrorState
          title="This story could not be loaded"
          message={error.message || "Check that the API server is running and try again."}
          onRetry={() => void refetch()}
        />
      </main>
    );
  }

  if (!post) {
    return (
      <main className="container page article-page">
        <div className="state-panel state-panel--empty not-found-inline">
          <span className="not-found-code">404</span>
          <h3>This page has gone blank</h3>
          <p>
            The story you are looking for does not exist, was removed, or is still a private
            draft.
          </p>
          <Link to="/" className="btn btn-primary">
            <ArrowLeftIcon width={17} height={17} />
            Back to the journal
          </Link>
        </div>
      </main>
    );
  }

  const publishedLabel = formatDate(post.publishedAt ?? post.createdAt);

  return (
    <main className="article-page">
      <div className="container article-container">
        <div className="article-topbar">
          <Link to="/" className="back-link">
            <ArrowLeftIcon width={17} height={17} />
            Back to the journal
          </Link>
          {post.viewerIsAuthor && (
            <div className="article-owner-actions">
              <Link to={`/edit/${post.slug}`} className="btn btn-secondary btn-sm">
                <PenIcon width={15} height={15} />
                Edit post
              </Link>
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={() => setConfirmOpen(true)}
              >
                <TrashIcon width={15} height={15} />
                Delete
              </button>
            </div>
          )}
        </div>

        {deleteError && (
          <p className="form-error banner-error" role="alert">
            {deleteError}
          </p>
        )}

        {!post.published && (
          <div className="draft-banner" role="status">
            <span className="status-dot" aria-hidden="true" />
            <div>
              <strong>This is a draft.</strong> Only you can see it. Publish it from the editor
              when it is ready.
            </div>
            <Link to={`/edit/${post.slug}`} className="btn btn-secondary btn-sm">
              Continue editing
            </Link>
          </div>
        )}

        <header className="article-header reveal">
          <div className="article-badges">
            <span className="chip chip--accent">{post.published ? "Essay" : "Draft"}</span>
            <span className="article-dateline">{publishedLabel}</span>
          </div>
          <h1>{post.title}</h1>
          <p className="article-lead">{post.excerpt}</p>
          <div className="article-byline">
            <Avatar name={post.author.name} image={post.author.image} size="md" />
            <div className="article-byline-text">
              <span className="article-author">{post.author.name}</span>
              <span className="article-byline-sub">
                {post.published ? "Contributing writer" : "Draft by you"}
              </span>
            </div>
            <span className="byline-divider" aria-hidden="true" />
            <span className="meta-item meta-item--icon">
              <ClockIcon width={15} height={15} />
              {post.readingTime} min read
            </span>
            <span className="meta-item meta-item--icon">
              <MessageCircleIcon width={15} height={15} />
              {post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}
            </span>
          </div>
        </header>

        <div className="reveal" style={{ animationDelay: "90ms" }}>
          <PostCover slug={post.slug} title={post.title} className="article-cover" />
        </div>

        <article className="prose reveal" style={{ animationDelay: "140ms" }}>
          {paragraphsOf(post.content).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </article>

        <aside className="author-card">
          <Avatar name={post.author.name} image={post.author.image} size="lg" />
          <div className="author-card-body">
            <span className="eyebrow">Written by</span>
            <h2>{post.author.name}</h2>
            <p>
              Writes about the quiet craft of making things — software, sentences, and the
              space between them. Based somewhere with good tea and a slow morning.
            </p>
          </div>
          <Link to="/" className="btn btn-secondary btn-sm author-card-action">
            More stories
          </Link>
        </aside>

        {post.published ? (
          <CommentsSection post={post} onChanged={() => refetch()} />
        ) : (
          <section className="comments comments--draft">
            <div className="comments-heading">
              <h2>Conversation</h2>
            </div>
            <div className="comment-signin">
              <div>
                <strong>Comments open once this post is published.</strong>
                <p>Publish the draft to share it with readers and start the conversation.</p>
              </div>
              <Link to={`/edit/${post.slug}`} className="btn btn-primary btn-sm">
                Open editor
              </Link>
            </div>
          </section>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this post?"
        description={`“${post.title}” and its comments will be permanently removed. This cannot be undone.`}
        busy={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleDeletePost()}
      />
    </main>
  );
}
