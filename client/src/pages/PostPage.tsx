import { useMutation, useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { CommentsSection } from "../components/CommentsSection";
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
import { DeletePostDocument, PostBySlugDocument } from "../lib/graphql";
import { authErrorMessage, formatDate, paragraphsOf } from "../lib/format";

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
            The story you are looking for does not exist, was removed, or is still a private draft.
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
              <strong>This is a draft.</strong> Only you can see it. Publish it from the editor when
              it is ready.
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
              Writes about the quiet craft of making things — software, sentences, and the space
              between them. Based somewhere with good tea and a slow morning.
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
