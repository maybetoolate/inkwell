import { useMutation, useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import {
  ClockIcon,
  EyeIcon,
  FileTextIcon,
  MessageCircleIcon,
  PenIcon,
  PlusIcon,
  TrashIcon,
} from "../components/Icons";
import { PostCover } from "../components/PostCover";
import { EmptyState, ErrorState } from "../components/StatePanels";
import { useSession } from "../lib/auth-client";
import {
  DeletePostDocument,
  MyPostsDocument,
  type PostSummaryFieldsFragment,
} from "../lib/graphql";
import { authErrorMessage, formatDate, formatRelativeTime } from "../lib/format";

function DashboardSkeleton() {
  return (
    <div className="dashboard-skeleton" role="status" aria-label="Loading your posts">
      {[0, 1, 2].map((item) => (
        <div key={item} className="skeleton skeleton--row" />
      ))}
    </div>
  );
}

export function DashboardPage() {
  const { data: session } = useSession();
  const { data, loading, error, refetch } = useQuery(MyPostsDocument, {
    fetchPolicy: "cache-and-network",
  });

  const [pendingDelete, setPendingDelete] = useState<PostSummaryFieldsFragment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [deletePost] = useMutation(DeletePostDocument);

  const posts = data?.myPosts ?? [];
  const published = posts.filter((post) => post.published);
  const drafts = posts.filter((post) => !post.published);
  const totalComments = posts.reduce((sum, post) => sum + post.commentCount, 0);
  const firstName = session?.user.name.split(" ")[0] ?? "writer";

  async function handleDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deletePost({ variables: { id: pendingDelete.id } });
      setPendingDelete(null);
      await refetch();
    } catch (error) {
      setDeleteError(authErrorMessage(error, "The post could not be deleted."));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="dashboard-page container page">
      <div className="dashboard-head reveal">
        <div>
          <span className="eyebrow">
            <PenIcon width={15} height={15} />
            Your writing desk
          </span>
          <h1>Welcome back, {firstName}.</h1>
          <p className="dashboard-lead">
            Drafts, published stories, and everything in between — all in one quiet place.
          </p>
        </div>
        <Link to="/write" className="btn btn-primary btn-lg">
          <PlusIcon width={18} height={18} />
          New post
        </Link>
      </div>

      <div className="stat-strip reveal" style={{ animationDelay: "70ms" }}>
        <div className="stat-card">
          <span className="stat-label">All stories</span>
          <strong>{data ? posts.length : "—"}</strong>
          <span className="stat-note">Across your desk</span>
        </div>
        <div className="stat-card stat-card--accent">
          <span className="stat-label">Published</span>
          <strong>{data ? published.length : "—"}</strong>
          <span className="stat-note">Out in the world</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Drafts</span>
          <strong>{data ? drafts.length : "—"}</strong>
          <span className="stat-note">Still taking shape</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Responses</span>
          <strong>{data ? totalComments : "—"}</strong>
          <span className="stat-note">From your readers</span>
        </div>
      </div>

      <div className="dashboard-list-head">
        <div>
          <span className="eyebrow">Your stories</span>
          <h2>Everything you have written</h2>
        </div>
        {data && posts.length > 0 && (
          <span className="section-aside">
            {published.length} published · {drafts.length}{" "}
            {drafts.length === 1 ? "draft" : "drafts"}
          </span>
        )}
      </div>

      {deleteError && (
        <p className="form-error banner-error" role="alert">
          {deleteError}
        </p>
      )}

      {loading && !data ? (
        <DashboardSkeleton />
      ) : error && !data ? (
        <ErrorState
          title="Your desk could not be loaded"
          message={error.message || "Check that the API server is running and try again."}
          onRetry={() => void refetch()}
        />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<FileTextIcon width={24} height={24} />}
          title="A clean desk, a blank page"
          description="You have not written anything yet. Start a draft or publish your first story right away."
          action={
            <Link to="/write" className="btn btn-primary">
              <PlusIcon width={17} height={17} />
              Write your first post
            </Link>
          }
        />
      ) : (
        <ul className="post-rows">
          {posts.map((post, index) => (
            <li
              key={post.id}
              className="post-row reveal"
              style={{ animationDelay: `${Math.min(index, 5) * 55}ms` }}
            >
              <Link
                to={`/posts/${post.slug}`}
                className="post-row-cover"
                tabIndex={-1}
                aria-hidden="true"
              >
                <PostCover slug={post.slug} title={post.title} index={index} />
              </Link>

              <div className="post-row-main">
                <div className="post-row-badges">
                  <span
                    className={`status-pill ${
                      post.published ? "status-pill--live" : "status-pill--draft"
                    }`}
                  >
                    <span className="status-dot" aria-hidden="true" />
                    {post.published ? "Published" : "Draft"}
                  </span>
                  <span className="post-row-updated">
                    Updated {formatRelativeTime(post.updatedAt)}
                  </span>
                </div>

                <Link to={`/posts/${post.slug}`} className="post-row-title">
                  {post.title}
                </Link>
                <p className="post-row-excerpt">{post.excerpt}</p>

                <div className="post-row-meta">
                  <span className="meta-item meta-item--icon">
                    <ClockIcon width={14} height={14} />
                    {post.readingTime} min read
                  </span>
                  <span className="meta-item meta-item--icon">
                    <MessageCircleIcon width={14} height={14} />
                    {post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}
                  </span>
                  <span className="meta-item">
                    {post.published && post.publishedAt
                      ? `Published ${formatDate(post.publishedAt)}`
                      : `Created ${formatDate(post.createdAt)}`}
                  </span>
                </div>
              </div>

              <div className="post-row-actions">
                <Link to={`/posts/${post.slug}`} className="btn btn-ghost btn-sm">
                  <EyeIcon width={16} height={16} />
                  View
                </Link>
                <Link to={`/edit/${post.slug}`} className="btn btn-secondary btn-sm">
                  <PenIcon width={15} height={15} />
                  Edit
                </Link>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  onClick={() => setPendingDelete(post)}
                  aria-label={`Delete ${post.title}`}
                  title="Delete post"
                >
                  <TrashIcon width={17} height={17} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this post?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” and its comments will be permanently removed. This cannot be undone.`
            : ""
        }
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </main>
  );
}
