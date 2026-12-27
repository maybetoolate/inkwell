import { useQuery } from "@apollo/client/react";
import { Link, useParams } from "react-router-dom";
import { EditorForm } from "../components/EditorForm";
import { PenIcon } from "../components/Icons";
import { ErrorState } from "../components/StatePanels";
import { PostForEditDocument } from "../lib/graphql";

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
