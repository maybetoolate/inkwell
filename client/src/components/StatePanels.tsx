import type { ReactNode } from "react";
import { AlertCircleIcon } from "./Icons";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went sideways",
  message = "We could not load this just now. Check that the API server is running and try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="state-panel state-panel--error" role="alert">
      <span className="state-icon state-icon--error" aria-hidden="true">
        <AlertCircleIcon width={24} height={24} />
      </span>
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  tone?: "default" | "compact";
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = "default",
}: EmptyStateProps) {
  return (
    <div
      className={`state-panel state-panel--empty ${tone === "compact" ? "state-panel--compact" : ""}`}
    >
      <span className="state-icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
