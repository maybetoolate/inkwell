import { coverVariant } from "../lib/format";

interface PostCoverProps {
  slug: string;
  title: string;
  index?: number;
  className?: string;
}

export function PostCover({ slug, title, index, className = "" }: PostCoverProps) {
  const variant = coverVariant(slug);
  const glyph = title.trim().charAt(0).toUpperCase() || "I";
  const number = index === undefined ? null : String(index + 1).padStart(2, "0");

  return (
    <div
      className={`post-cover post-cover--${variant} ${className}`.trim()}
      aria-hidden="true"
    >
      <span className="cover-ring cover-ring--one" />
      <span className="cover-ring cover-ring--two" />
      <div className="cover-top">
        <span className="cover-kicker">Inkwell Journal</span>
        {number && <span className="cover-no">No. {number}</span>}
      </div>
      <span className="cover-glyph">{glyph}</span>
      <div className="cover-bottom">
        <span className="cover-rule" />
        <span className="cover-caption">Essays on code, craft &amp; attention</span>
      </div>
    </div>
  );
}
