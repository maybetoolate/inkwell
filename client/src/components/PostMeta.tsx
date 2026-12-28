import type { PostSummaryFieldsFragment } from "../lib/graphql";
import { formatDate } from "../lib/format";
import { ClockIcon, MessageCircleIcon } from "./Icons";

interface PostMetaProps {
  post: Pick<
    PostSummaryFieldsFragment,
    "readingTime" | "commentCount" | "published" | "publishedAt" | "createdAt"
  >;
  showDate?: boolean;
  iconSize?: number;
}

export function PostMeta({ post, showDate = false, iconSize = 14 }: PostMetaProps) {
  return (
    <>
      <span className="meta-item meta-item--icon">
        <ClockIcon width={iconSize} height={iconSize} />
        {post.readingTime} min read
      </span>
      <span className="meta-item meta-item--icon">
        <MessageCircleIcon width={iconSize} height={iconSize} />
        {post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}
      </span>
      {showDate && (
        <span className="meta-item">
          {post.published && post.publishedAt
            ? `Published ${formatDate(post.publishedAt)}`
            : `Created ${formatDate(post.createdAt)}`}
        </span>
      )}
    </>
  );
}
