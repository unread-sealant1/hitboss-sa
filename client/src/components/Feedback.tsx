import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "../lib/format";

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={cx("spin", className)} aria-hidden="true" />;
}

/** Full-viewport loader used while a page's primary data is loading. */
export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="page-loader__bars" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <p className="page-loader__label">{label}</p>
    </div>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span className={cx("skeleton", className)} style={style} aria-hidden="true" />;
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({ title = "Something went wrong", message, onRetry, compact = false }: ErrorStateProps) {
  return (
    <div className={cx("state-box state-box--error", compact && "state-box--compact")} role="alert">
      <AlertCircle size={compact ? 24 : 34} aria-hidden="true" />
      <h3 className="state-box__title">{title}</h3>
      {message && <p className="state-box__text">{message}</p>}
      {onRetry && (
        <button type="button" className="btn btn--ghost btn--sm" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  message?: string;
  children?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ title, message, children, compact = false }: EmptyStateProps) {
  return (
    <div className={cx("state-box", compact && "state-box--compact")}>
      <h3 className="state-box__title">{title}</h3>
      {message && <p className="state-box__text">{message}</p>}
      {children}
    </div>
  );
}
