import { Link } from "react-router-dom";

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Inkwell home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
          <path
            d="M12 3.4c3.3 4.2 5.2 6.9 5.2 9.4a5.2 5.2 0 0 1-10.4 0c0-2.5 1.9-5.2 5.2-9.4Z"
            fill="currentColor"
          />
          <path
            d="M9.5 13.7c.4 1.3 1.4 2.1 2.7 2.3"
            stroke="var(--brand-mark-cut)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="brand-word">
        Inkwell<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
