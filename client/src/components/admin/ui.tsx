import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { useLockBodyScroll } from "../../hooks/useLockBodyScroll";
import { cx } from "../../lib/format";
import { Spinner } from "../Feedback";

/* -------------------------------------------------------------------------- */
/*  Focus trap + escape handling for admin overlays                           */
/* -------------------------------------------------------------------------- */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useOverlay(open: boolean, containerRef: RefObject<HTMLElement | null>, onEscape: () => void) {
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;
  useLockBodyScroll(open);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const container = containerRef.current;
    // Move focus into the overlay (first focusable element, or the container itself).
    const focusTarget = container?.querySelector<HTMLElement>(FOCUSABLE) ?? container;
    window.setTimeout(() => focusTarget?.focus({ preventScroll: true }), 40);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        escapeRef.current();
        return;
      }
      if (event.key !== "Tab" || !containerRef.current) return;
      const nodes = Array.from(containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      if (nodes.length === 0) {
        event.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === containerRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previous && typeof previous.focus === "function" && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open, containerRef]);
}

/* -------------------------------------------------------------------------- */
/*  Slide-over drawer                                                         */
/* -------------------------------------------------------------------------- */

interface DrawerProps {
  open: boolean;
  title: string;
  eyebrow?: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "default" | "wide";
}

export function Drawer({ open, title, eyebrow, subtitle, onClose, children, footer, size = "default" }: DrawerProps) {
  const panelRef = useRef<HTMLElement>(null);
  const titleId = useId();
  useOverlay(open, panelRef, onClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="ad-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.aside
            ref={panelRef}
            className={cx("ad-drawer", size === "wide" && "ad-drawer--wide")}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.34 }}
          >
            <header className="ad-drawer__head">
              <div className="ad-drawer__heading">
                {eyebrow && <p className="ad-drawer__eyebrow">{eyebrow}</p>}
                <h2 id={titleId} className="ad-drawer__title">
                  {title}
                </h2>
                {subtitle && <p className="ad-drawer__sub">{subtitle}</p>}
              </div>
              <button type="button" className="ad-iconbtn" onClick={onClose} aria-label="Close panel">
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <div className="ad-drawer__body">{children}</div>
            {footer && <footer className="ad-drawer__foot">{footer}</footer>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*  Confirmation dialog                                                       */
/* -------------------------------------------------------------------------- */

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  tone?: "danger" | "default";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  busy = false,
  tone = "danger",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();
  useOverlay(open, dialogRef, () => {
    if (!busy) onCancel();
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="ad-overlay ad-overlay--center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) onCancel();
          }}
        >
          <motion.div
            ref={dialogRef}
            className="ad-confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={bodyId}
            tabIndex={-1}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={cx("ad-confirm__icon", tone === "danger" && "ad-confirm__icon--danger")}>
              <AlertTriangle size={20} aria-hidden="true" />
            </div>
            <h2 id={titleId} className="ad-confirm__title">
              {title}
            </h2>
            <div id={bodyId} className="ad-confirm__text">
              {message}
            </div>
            <div className="ad-confirm__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel} disabled={busy}>
                {cancelLabel}
              </button>
              <button
                type="button"
                className={cx("btn btn--sm", tone === "danger" ? "btn--primary" : "btn--light")}
                onClick={onConfirm}
                disabled={busy}
              >
                {busy && <Spinner size={14} />}
                {busy ? "Working…" : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small presentational helpers                                              */
/* -------------------------------------------------------------------------- */

export type PillTone = "success" | "warning" | "danger" | "muted" | "crimson" | "info";

export function Pill({ tone = "muted", children }: { tone?: PillTone; children: ReactNode }) {
  return <span className={cx("ad-pill", `ad-pill--${tone}`)}>{children}</span>;
}

interface AdminPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPage: (page: number) => void;
  busy?: boolean;
}

export function AdminPagination({ page, totalPages, total, onPage, busy = false }: AdminPaginationProps) {
  if (total <= 0) return null;
  return (
    <div className="ad-pagination">
      <p className="ad-pagination__summary">
        Page <strong>{page}</strong> of <strong>{Math.max(1, totalPages)}</strong>
        <span aria-hidden="true"> · </span>
        {total} {total === 1 ? "item" : "items"}
      </p>
      <div className="ad-pagination__controls">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => onPage(page - 1)}
          disabled={busy || page <= 1}
        >
          <ChevronLeft size={15} aria-hidden="true" /> Previous
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => onPage(page + 1)}
          disabled={busy || page >= totalPages}
        >
          Next <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface AdminPageHeadProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function AdminPageHead({ eyebrow, title, description, actions }: AdminPageHeadProps) {
  return (
    <header className="ad-page-head">
      <div className="ad-page-head__text">
        {eyebrow && <p className="ad-page-head__eyebrow">{eyebrow}</p>}
        <h1 className="ad-page-head__title">{title}</h1>
        {description && <p className="ad-page-head__desc">{description}</p>}
      </div>
      {actions && <div className="ad-page-head__actions">{actions}</div>}
    </header>
  );
}

/** Simple label + control wrapper for hand-built admin forms. */
export function AdminFormField({
  label,
  htmlFor,
  required,
  optional,
  hint,
  error,
  full,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  error?: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cx("field", "af-field", error && "is-invalid", full && "field--full")}>
      <label className="field__label" htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="field__req" aria-hidden="true">
            *
          </span>
        ) : optional ? (
          <span className="field__optional">optional</span>
        ) : null}
      </label>
      {children}
      {hint && !error && <p className="field__hint">{hint}</p>}
      {error && (
        <p className="field__error" role="alert">
          <AlertTriangle size={13} aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
}

export function AdminNotice({ tone = "info", children }: { tone?: "info" | "warning" | "danger" | "success"; children: ReactNode }) {
  return <div className={cx("ad-notice", `ad-notice--${tone}`)}>{children}</div>;
}
