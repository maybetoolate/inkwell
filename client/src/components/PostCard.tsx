import { Link } from "react-router-dom";
import type { PostSummaryFieldsFragment } from "../lib/graphql";
import { formatDate } from "../lib/format";
import { Avatar } from "./Avatar";
import { ArrowUpRightIcon, ClockIcon } from "./Icons";
import { PostCover } from "./PostCover";

interface PostCardProps {
  post: PostSummaryFieldsFragment;
  index: number;
  featured?: boolean;
}

export function PostCard({ post, index, featured = false }: PostCardProps) {
  return (
    <article
      className={`post-card reveal ${featured ? "post-card--featured" : ""}`}
      style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <Link to={`/posts/${post.slug}`} className="post-card-link">
        <PostCover
          slug={post.slug}
          title={post.title}
          index={index}
          className="post-card-cover"
        />
        <div className="post-card-body">
          <div className="post-card-meta">
            <span className="chip chip--soft">{featured ? "Featured essay" : "Essay"}</span>
            <span className="meta-item">{formatDate(post.publishedAt ?? post.createdAt)}</span>
            <span className="meta-item meta-item--icon">
              <ClockIcon width={14} height={14} />
              {post.readingTime} min read
            </span>
          </div>
          <h3 className="post-card-title">{post.title}</h3>
          <p className="post-card-excerpt">{post.excerpt}</p>
          <div className="post-card-foot">
            <div className="author-line">
              <Avatar name={post.author.name} image={post.author.image} size="sm" />
              <div className="author-line-text">
                <span className="author-name">{post.author.name}</span>
                <span className="author-role">
                  {post.commentCount === 0
                    ? "No comments yet"
                    : `${post.commentCount} ${post.commentCount === 1 ? "comment" : "comments"}`}
                </span>
              </div>
            </div>
            <span className="read-link">
              {featured ? "Read story" : "Read"}
              <ArrowUpRightIcon width={17} height={17} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
