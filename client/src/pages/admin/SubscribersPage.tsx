import { AlertCircle, Download, Mail, RefreshCw, Search, Trash2, UserCheck, UserX, X } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorState, Skeleton, Spinner } from "../../components/Feedback";
import { AdminPageHead, AdminPagination, ConfirmDialog, Pill } from "../../components/admin/ui";
import { Seo } from "../../components/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { errorMessage } from "../../lib/api";
import { cx, formatDateShort, formatDateTime } from "../../lib/format";
import {
  deleteSubscriberAdmin,
  downloadSubscribersCsv,
  listSubscribers,
  updateSubscriberAdmin,
  type ResourceListResult,
} from "../../services/admin";
import type { Subscriber, SubscriberStatus } from "../../types";

function SubscriberRowsSkeleton() {
  return (
    <div className="ad-table-skeleton" role="status" aria-label="Loading subscribers">
      {Array.from({ length: 5 }).map((_, index) => (
        <div className="ad-table-skeleton__row ad-table-skeleton__row--wide" key={index}>
          <div className="ad-table-skeleton__stack">
            <Skeleton className="ad-table-skeleton__title" />
            <Skeleton className="ad-table-skeleton__sub" />
          </div>
          <Skeleton className="ad-table-skeleton__cell" />
          <Skeleton className="ad-table-skeleton__cell" />
        </div>
      ))}
    </div>
  );
}

export function SubscribersPage() {
  const { token, admin } = useAuth();
  const toast = useToast();
  const isSuperAdmin = admin?.role === "super_admin";

  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [page, setPage] = useState(1);

  const query = { status: status || undefined, search: debouncedSearch.trim() || undefined, page, limit: 20 };
  const { data, loading, error, reload } = useAsync<ResourceListResult<Subscriber>>(
    (signal) => listSubscribers(token ?? "", query, signal),
    [token, status, debouncedSearch, page]
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subscriber | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const counts = data?.meta.counts;
  const activeFilters = Boolean(status || search.trim());

  async function toggleStatus(subscriber: Subscriber) {
    if (busyId) return;
    const next: SubscriberStatus = subscriber.status === "subscribed" ? "unsubscribed" : "subscribed";
    setBusyId(subscriber.id);
    try {
      await updateSubscriberAdmin(token ?? "", subscriber.id, next);
      toast.success(
        next === "unsubscribed"
          ? `${subscriber.email} marked as unsubscribed.`
          : `${subscriber.email} marked as subscribed.`
      );
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Unable to update this subscriber."));
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteSubscriberAdmin(token ?? "", deleteTarget.id);
      toast.success(`${deleteTarget.email} removed from the list.`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Unable to delete this subscriber."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleExport() {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadSubscribersCsv(token ?? "");
      toast.success("Subscriber CSV downloaded.");
    } catch (err) {
      toast.error(errorMessage(err, "Unable to export subscribers."));
    } finally {
      setExporting(false);
    }
  }

  const statusTabs: Array<{ value: string; label: string; count?: number }> = [
    { value: "", label: "All" },
    { value: "subscribed", label: "Subscribed", count: counts?.subscribed },
    { value: "unsubscribed", label: "Unsubscribed", count: counts?.unsubscribed },
  ];

  return (
    <div className="ad-page">
      <Seo title="Newsletter subscribers" noIndex />
      <AdminPageHead
        eyebrow="Audience"
        title="Newsletter subscribers"
        description="People who signed up for release drops, Balcony Mix announcements and appearances. Unsubscribes are processed immediately."
        actions={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={reload} disabled={loading}>
              <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" /> Refresh
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleExport} disabled={exporting}>
              {exporting ? <Spinner size={15} aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
              {exporting ? "Preparing…" : "Export CSV"}
            </button>
          </>
        }
      />

      <div className="ad-notice ad-notice--info">
        <AlertCircle size={16} aria-hidden="true" />
        <p>
          <strong>Email delivery is not connected yet.</strong> Subscribers are stored securely in the website database, but
          campaigns cannot be sent from this dashboard. Export the list as CSV (all subscribers) to import into your email
          tool. Unsubscribed addresses should be excluded from sends.
        </p>
      </div>

      <div className="ad-tabs" role="group" aria-label="Filter subscribers by status">
        {statusTabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            className={cx("ad-tab", status === tab.value && "is-active")}
            onClick={() => {
              setStatus(tab.value);
              setPage(1);
            }}
          >
            {tab.label}
            {typeof tab.count === "number" && <span className="ad-tab__count">{tab.count}</span>}
          </button>
        ))}
      </div>

      <div className="ad-toolbar">
        <div className="search-field ad-toolbar__search">
          <Search size={17} aria-hidden="true" />
          <input
            className="search-field__input"
            type="search"
            value={search}
            placeholder="Search email address or source…"
            aria-label="Search subscribers"
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              className="search-field__clear"
              aria-label="Clear search"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        {activeFilters && (
          <div className="ad-toolbar__controls">
            <button
              type="button"
              className="text-link text-link--button ad-toolbar__clear"
              onClick={() => {
                setSearch("");
                setStatus("");
                setPage(1);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      <section className="ad-panel" aria-label="Newsletter subscribers">
        <div className="ad-panel__head">
          <p className="ad-panel__count">
            {data ? `${data.meta.total} ${data.meta.total === 1 ? "subscriber" : "subscribers"}${activeFilters ? " matching your filters" : ""}` : "Loading…"}
          </p>
          <button type="button" className="icon-btn icon-btn--sm" onClick={reload} disabled={loading} aria-label="Refresh subscribers">
            <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" />
          </button>
        </div>

        {error && !data ? (
          <ErrorState title="Unable to load subscribers" message={error} onRetry={reload} />
        ) : !data ? (
          <SubscriberRowsSkeleton />
        ) : data.items.length === 0 ? (
          <EmptyState
            title={activeFilters ? "No subscribers match these filters" : "No subscribers yet"}
            message={
              activeFilters
                ? "Try a different search term, or clear the filters to see everyone."
                : "When visitors join the newsletter from the website footer or the newsletter page, they will appear here."
            }
          >
            {activeFilters && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setSearch("");
                  setStatus("");
                  setPage(1);
                }}
              >
                Clear filters
              </button>
            )}
          </EmptyState>
        ) : (
          <>
            {error && (
              <div className="form-alert ad-panel__alert" role="alert">
                <AlertCircle size={16} aria-hidden="true" /> <span>{error}</span>
              </div>
            )}
            <div className={cx("admin-table-wrap", loading && "is-refreshing")}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Email address</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="ad-col-optional">
                      Source
                    </th>
                    <th scope="col" className="ad-col-optional">
                      Joined
                    </th>
                    <th scope="col" className="ad-col-actions">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((subscriber) => (
                    <tr key={subscriber.id}>
                      <td>
                        <div className="ad-cell-main">
                          <span className="ad-social-mark" aria-hidden="true">
                            <Mail size={16} />
                          </span>
                          <span className="ad-cell-stack">
                            <span className="ad-cell-title ad-cell-title--email">{subscriber.email}</span>
                            {subscriber.unsubscribedAt && (
                              <span className="ad-cell-sub">Unsubscribed {formatDateShort(subscriber.unsubscribedAt)}</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td>
                        {subscriber.status === "subscribed" ? (
                          <Pill tone="success">Subscribed</Pill>
                        ) : (
                          <Pill tone="muted">Unsubscribed</Pill>
                        )}
                      </td>
                      <td className="ad-col-optional">
                        <span className="ad-cell-sub">{subscriber.source || "website"}</span>
                      </td>
                      <td className="ad-col-optional">
                        <span className="ad-mono" title={subscriber.consent ? "Consent recorded" : undefined}>
                          {formatDateTime(subscriber.createdAt)}
                        </span>
                      </td>
                      <td className="ad-col-actions">
                        <div className="ad-row-actions">
                          <button
                            type="button"
                            className="ad-iconbtn"
                            onClick={() => toggleStatus(subscriber)}
                            disabled={busyId === subscriber.id}
                            aria-label={
                              subscriber.status === "subscribed"
                                ? `Mark ${subscriber.email} as unsubscribed`
                                : `Mark ${subscriber.email} as subscribed`
                            }
                            title={subscriber.status === "subscribed" ? "Mark as unsubscribed" : "Mark as subscribed"}
                          >
                            {busyId === subscriber.id ? (
                              <Spinner size={15} aria-hidden="true" />
                            ) : subscriber.status === "subscribed" ? (
                              <UserX size={15} aria-hidden="true" />
                            ) : (
                              <UserCheck size={15} aria-hidden="true" />
                            )}
                          </button>
                          {isSuperAdmin && (
                            <button
                              type="button"
                              className="ad-iconbtn ad-iconbtn--danger"
                              onClick={() => setDeleteTarget(subscriber)}
                              aria-label={`Delete ${subscriber.email}`}
                              title="Delete permanently"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination
              page={data.meta.page ?? page}
              totalPages={Math.max(1, data.meta.totalPages ?? 1)}
              total={data.meta.total}
              onPage={setPage}
              busy={loading}
            />
          </>
        )}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this subscriber?"
        message={
          <>
            <strong>{deleteTarget?.email}</strong> will be permanently removed from the newsletter list. This cannot be undone.
          </>
        }
        confirmLabel="Delete permanently"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
