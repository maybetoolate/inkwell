import { useMutation, useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  EyeIcon,
  PenIcon,
  SparklesIcon,
} from "../components/Icons";
import { PostCover } from "../components/PostCover";
import { ErrorState } from "../components/StatePanels";
import {
  CreatePostDocument,
  PostForEditDocument,
  UpdatePostDocument,
  type PostForEditQuery,
} from "../lib/graphql";
import { authErrorMessage, paragraphsOf, readingTimeOf, wordCount } from "../lib/format";

type EditorAction = "save" | "publish" | "unpublish";
type EditPost = NonNullable<PostForEditQuery["post"]>;

function previewSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return slug || "untitled-story";
}

interface EditorFormProps {
  post?: EditPost;
}

function EditorForm({ post }: EditorFormProps) {
  const navigate = useNavigate();
  const isEditing = Boolean(post);
  const isPublished = Boolean(post?.published);

  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<EditorAction | null>(null);

  const [createPost] = useMutation(CreatePostDocument);
  const [updatePost] = useMutation(UpdatePostDocument);

  const busy = busyAction !== null;
  const words = wordCount(content);
  const readingTime = readingTimeOf(content);
  const paragraphs = paragraphsOf(content);
  const previewKey = post?.slug ?? previewSlug(title);

  function validate(): string | null {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (cleanTitle.length < 3) return "Give your story a title of at least 3 characters.";
    if (cleanTitle.length > 120) return "Titles are limited to 120 characters.";
    if (cleanContent.length < 20)
      return "Your story needs at least 20 characters before it can be saved.";
    if (cleanContent.length > 50_000) return "Stories are limited to 50,000 characters.";
    return null;
  }

  async function handleAction(action: EditorAction) {
    if (busy) return;
    setFormError(null);

    if (action !== "unpublish") {
      const validationError = validate();
      if (validationError) {
        setFormError(validationError);
        return;
      }
    }

    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    setBusyAction(action);

    try {
      let slug = post?.slug;

      if (post) {
        const input =
          action === "unpublish"
            ? { published: false }
            : {
                title: cleanTitle,
                content: cleanContent,
                ...(action === "publish" ? { published: true } : {}),
              };
        const result = await updatePost({ variables: { id: post.id, input } });
        slug = result.data?.updatePost.slug ?? slug;
      } else {
        const result = await createPost({
          variables: {
            input: {
              title: cleanTitle,
              content: cleanContent,
              published: action === "publish",
            },
          },
        });
        slug = result.data?.createPost.slug;
      }

      if (!slug) throw new Error("The server did not return the saved story.");
      navigate(`/posts/${slug}`, { replace: !isEditing });
    } catch (error) {
      setFormError(
        authErrorMessage(
          error,
          action === "publish"
            ? "Your story could not be published. Please try again."
            : "Your story could not be saved. Please try again.",
        ),
      );
      setBusyAction(null);
    }
  }

  return (
    <div className="editor-page container page">
      <div className="editor-topbar">
        <Link to="/dashboard" className="back-link">
          <ArrowLeftIcon width={17} height={17} />
          My posts
        </Link>
        <span className={`status-pill ${isPublished ? "status-pill--live" : "status-pill--draft"}`}>
          <span className="status-dot" aria-hidden="true" />
          {isPublished ? "Published" : "Draft"}
        </span>
      </div>

      <div className="editor-heading">
        <div>
          <span className="eyebrow">
            <PenIcon width={15} height={15} />
            {isEditing ? "Edit story" : "New story"}
          </span>
          <h1>
            {isEditing
              ? isPublished
                ? "Polish your published story."
                : "Shape your draft."
              : "Start with a sentence."}
          </h1>
        </div>
        <p className="editor-heading-aside">
          {isPublished
            ? "Changes go live as soon as you save. You can also unpublish to keep working on it privately."
            : "Draft it here, preview it on the right, and publish whenever it feels ready."}
        </p>
      </div>

      {formError && (
        <div className="form-alert" role="alert">
          <AlertCircleIcon width={19} height={19} />
          <span>{formError}</span>
        </div>
      )}

      <div className="editor-grid">
        <form className="editor-panel" onSubmit={(event) => event.preventDefault()}>
          <div className="editor-field">
            <div className="editor-field-head">
              <label htmlFor="post-title">Title</label>
              <span className="field-hint">{title.length}/120</span>
            </div>
            <input
              id="post-title"
              className="title-input"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Give your story a title…"
              maxLength={120}
              autoComplete="off"
              autoFocus={!isEditing}
              disabled={busy}
            />
          </div>

          <div className="editor-divider" />

          <div className="editor-field">
            <div className="editor-field-head">
              <label htmlFor="post-content">Story</label>
              <span className="field-hint">Separate paragraphs with a blank line.</span>
            </div>
            <textarea
              id="post-content"
              className="content-input"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Tell us what you have been thinking about…"
              rows={16}
              maxLength={50_000}
              disabled={busy}
            />
            <div className="field-meta">
              <span>
                {words} {words === 1 ? "word" : "words"}
              </span>
              <span>{content.length.toLocaleString()}/50,000 characters</span>
            </div>
          </div>

          <div className="editor-actions">
            {isPublished ? (
              <>
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  onClick={() => void handleAction("unpublish")}
                  disabled={busy}
                >
                  {busyAction === "unpublish" ? "Unpublishing…" : "Unpublish"}
                </button>
                <span className="editor-actions-spacer" />
                <Link to={`/posts/${post?.slug}`} className="btn btn-secondary">
                  <EyeIcon width={17} height={17} />
                  View live
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void handleAction("save")}
                  disabled={busy}
                >
                  {busyAction === "save" ? "Saving…" : "Save changes"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void handleAction("save")}
                  disabled={busy}
                >
                  {busyAction === "save" ? "Saving…" : isEditing ? "Save draft" : "Save as draft"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void handleAction("publish")}
                  disabled={busy}
                >
                  {busyAction === "publish"
                    ? "Publishing…"
                    : isEditing
                      ? "Publish changes"
                      : "Publish story"}
                  <ArrowRightIcon width={17} height={17} />
                </button>
              </>
            )}
          </div>
        </form>

        <aside className="editor-preview" aria-label="Live preview">
          <div className="editor-preview-head">
            <span className="eyebrow">Live preview</span>
            <span className="editor-preview-badge">{isPublished ? "Published" : "Draft"}</span>
          </div>

          <div className="preview-card">
            <PostCover
              slug={previewKey}
              title={title || "Untitled story"}
              className="preview-cover"
            />
            <div className="preview-body">
              <div className="post-card-meta">
                <span className="chip chip--soft">Essay</span>
                <span className="meta-item meta-item--icon">
                  <ClockIcon width={14} height={14} />
                  {readingTime} min read
                </span>
              </div>
              <h2 className={title.trim() ? "" : "is-placeholder"}>
                {title.trim() || "Your title will appear here"}
              </h2>
              <div className="preview-prose">
                {paragraphs.length > 0 ? (
                  paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
                ) : (
                  <p className="preview-placeholder">
                    Your story preview will take shape here as you write…
                  </p>
                )}
              </div>
            </div>
          </div>

          <p className="editor-preview-note">
            <SparklesIcon width={15} height={15} />
            Nothing is saved until you choose a button.
          </p>
        </aside>
      </div>
    </div>
  );
}

function EditPostLoader({ slug }: { slug: string }) {
  const { data, loading, error, refetch } = useQuery(PostForEditDocument, {
    variables: { slug },
    fetchPolicy: "cache-and-network",
  });

  if (loading && !data) {
    return (
      <div className="container page">
        <div className="editor-loading" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>Opening your draft…</span>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="container page">
        <ErrorState
          title="The editor could not be opened"
          message={error.message || "Check that the API server is running and try again."}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const post = data?.post;
  if (!post || !post.viewerIsAuthor) {
    return (
      <div className="container page">
        <div className="state-panel state-panel--empty not-found-inline">
          <span className="state-icon" aria-hidden="true">
            <PenIcon width={24} height={24} />
          </span>
          <h3>{post ? "This story belongs to another writer" : "We could not find that story"}</h3>
          <p>
            {post
              ? "You can only edit posts that you created. Head back to your own desk to keep writing."
              : "It may have been deleted, or the link might be wrong."}
          </p>
          <Link to="/dashboard" className="btn btn-primary">
            Back to my posts
          </Link>
        </div>
      </div>
    );
  }

  return <EditorForm key={post.id} post={post} />;
}

export function EditorPage() {
  const { slug } = useParams();

  if (slug) return <EditPostLoader slug={slug} />;
  return <EditorForm />;
}
