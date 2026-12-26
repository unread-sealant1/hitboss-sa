import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Search,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { EmptyState, ErrorState, Skeleton, Spinner } from "../../components/Feedback";
import { AdminPageHead, AdminPagination, ConfirmDialog, Drawer, Pill, type PillTone } from "../../components/admin/ui";
import { Seo } from "../../components/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { errorMessage } from "../../lib/api";
import {
  BOOKING_CATEGORY_LABELS,
  BOOKING_CATEGORY_OPTIONS,
  BOOKING_STATUS_LABELS,
  BOOKING_STATUS_OPTIONS,
} from "../../lib/constants";
import { cx, formatDate, formatDateShort, formatDateTime } from "../../lib/format";
import {
  deleteBookingAdmin,
  listBookings,
  updateBookingAdmin,
  type ResourceListResult,
} from "../../services/admin";
import type { Booking, BookingStatus } from "../../types";

const STATUS_TONES: Record<BookingStatus, PillTone> = {
  new: "crimson",
  in_review: "warning",
  responded: "success",
  closed: "muted",
  spam: "danger",
};

function BookingRowsSkeleton() {
  return (
    <div className="ad-table-skeleton" role="status" aria-label="Loading bookings">
      {Array.from({ length: 5 }).map((_, index) => (
        <div className="ad-table-skeleton__row ad-table-skeleton__row--wide" key={index}>
          <div className="ad-table-skeleton__stack">
            <Skeleton className="ad-table-skeleton__title" />
            <Skeleton className="ad-table-skeleton__sub" />
          </div>
          <Skeleton className="ad-table-skeleton__cell" />
          <Skeleton className="ad-table-skeleton__cell" />
          <Skeleton className="ad-table-skeleton__cell" />
        </div>
      ))}
    </div>
  );
}

export function BookingsPage() {
  const { token, admin } = useAuth();
  const toast = useToast();
  const isSuperAdmin = admin?.role === "super_admin";

  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") ?? "";
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [page, setPage] = useState(1);

  function setStatus(next: string) {
    setPage(1);
    const params = new URLSearchParams(searchParams);
    if (next) params.set("status", next);
    else params.delete("status");
    setSearchParams(params, { replace: true });
  }

  const query = {
    status: status || undefined,
    category: category || undefined,
    search: debouncedSearch.trim() || undefined,
    page,
    limit: 15,
  };

  const { data, loading, error, reload } = useAsync<ResourceListResult<Booking>>(
    (signal) => listBookings(token ?? "", query, signal),
    [token, status, category, debouncedSearch, page]
  );

  const activeFilters = Boolean(status || category || search.trim());

  /* ------------------------------ Detail state ---------------------------- */

  const [selected, setSelected] = useState<Booking | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState<BookingStatus>("new");
  const [draftNotes, setDraftNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function openBooking(booking: Booking) {
    setSelected(booking);
    setDraftStatus(booking.status);
    setDraftNotes(booking.adminNotes ?? "");
    setDetailError(null);
    setDirty(false);
    setDetailOpen(true);
  }

  function requestCloseDetail() {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else setDetailOpen(false);
  }

  async function saveBooking() {
    if (!selected || saving) return;
    setSaving(true);
    setDetailError(null);
    try {
      const updated = await updateBookingAdmin(token ?? "", selected.id, { status: draftStatus, adminNotes: draftNotes });
      setSelected(updated);
      setDirty(false);
      toast.success(`Enquiry ${updated.reference} updated.`);
      reload();
    } catch (err) {
      setDetailError(errorMessage(err, "Unable to save this enquiry."));
    } finally {
      setSaving(false);
    }
  }

  async function removeBooking() {
    if (!selected || deleting) return;
    setDeleting(true);
    try {
      await deleteBookingAdmin(token ?? "", selected.id);
      toast.success(`Enquiry ${selected.reference} deleted.`);
      setConfirmDelete(false);
      setDetailOpen(false);
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Unable to delete this enquiry."));
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  const newCount = data?.meta.newCount ?? 0;

  return (
    <div className="ad-page">
      <Seo title="Bookings" noIndex />
      <AdminPageHead
        eyebrow="Audience"
        title="Bookings"
        description="Enquiries submitted through the public booking form. Update the status as you work through them and keep private notes for the team."
        actions={
          <button type="button" className="btn btn--ghost btn--sm" onClick={reload} disabled={loading}>
            <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" /> Refresh
          </button>
        }
      />

      <div className="ad-tabs" role="group" aria-label="Filter bookings by status">
        <button type="button" className={cx("ad-tab", status === "" && "is-active")} onClick={() => setStatus("")}>
          All
        </button>
        {BOOKING_STATUS_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={cx("ad-tab", status === option.value && "is-active")}
            onClick={() => setStatus(option.value)}
          >
            {option.label}
            {option.value === "new" && newCount > 0 && <span className="ad-tab__count">{newCount}</span>}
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
            placeholder="Search name, email, reference, message…"
            aria-label="Search bookings"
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
        <div className="ad-toolbar__controls">
          <select
            className="select select--sm ad-toolbar__select"
            value={category}
            aria-label="Filter by enquiry category"
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Category: All</option>
            {BOOKING_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {activeFilters && (
            <button
              type="button"
              className="text-link text-link--button ad-toolbar__clear"
              onClick={() => {
                setSearch("");
                setCategory("");
                setStatus("");
                setPage(1);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <section className="ad-panel" aria-label="Booking enquiries">
        <div className="ad-panel__head">
          <p className="ad-panel__count">
            {data ? `${data.meta.total} ${data.meta.total === 1 ? "enquiry" : "enquiries"}${activeFilters ? " matching your filters" : ""}` : "Loading…"}
            {newCount > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="ad-panel__new">{newCount} new</span>
              </>
            )}
          </p>
          <button type="button" className="icon-btn icon-btn--sm" onClick={reload} disabled={loading} aria-label="Refresh bookings">
            <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" />
          </button>
        </div>

        {error && !data ? (
          <ErrorState title="Unable to load bookings" message={error} onRetry={reload} />
        ) : !data ? (
          <BookingRowsSkeleton />
        ) : data.items.length === 0 ? (
          <EmptyState
            title={activeFilters ? "No enquiries match these filters" : "No booking enquiries yet"}
            message={
              activeFilters
                ? "Try a different search term or clear the filters to see every enquiry."
                : "When someone submits the booking form on the website, their enquiry will appear here."
            }
          >
            {activeFilters && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setSearch("");
                  setCategory("");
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
              <table className="admin-table admin-table--bookings">
                <thead>
                  <tr>
                    <th scope="col">Enquiry</th>
                    <th scope="col">Category</th>
                    <th scope="col" className="ad-col-optional">
                      Event
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col" className="ad-col-optional">
                      Received
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((booking) => (
                    <tr key={booking.id} className="admin-table__row" onClick={() => openBooking(booking)}>
                      <td>
                        <div className="ad-cell-stack">
                          <span className="ad-cell-title">{booking.name}</span>
                          <span className="ad-cell-sub">
                            {booking.organisation ? `${booking.organisation} · ` : ""}
                            {booking.email}
                          </span>
                        </div>
                      </td>
                      <td>
                        <Pill tone="muted">{BOOKING_CATEGORY_LABELS[booking.category]}</Pill>
                      </td>
                      <td className="ad-col-optional">
                        <span className="ad-cell-stack">
                          <span className="ad-cell-sub">{booking.eventDate ? formatDateShort(booking.eventDate) : "Date not set"}</span>
                          {booking.eventLocation && <span className="ad-cell-sub">{booking.eventLocation}</span>}
                        </span>
                      </td>
                      <td>
                        <Pill tone={STATUS_TONES[booking.status]}>{BOOKING_STATUS_LABELS[booking.status]}</Pill>
                      </td>
                      <td className="ad-col-optional">
                        <span className="ad-mono">{formatDateShort(booking.createdAt)}</span>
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

      <Drawer
        open={detailOpen}
        onClose={requestCloseDetail}
        eyebrow={selected ? `Enquiry · ${selected.reference}` : "Enquiry"}
        title={selected?.name ?? ""}
        subtitle={selected ? `Received ${formatDateTime(selected.createdAt)}` : undefined}
        footer={
          <>
            {isSuperAdmin && selected && (
              <button
                type="button"
                className="btn btn--ghost btn--sm ad-btn-danger"
                onClick={() => setConfirmDelete(true)}
                disabled={saving}
              >
                <Trash2 size={14} aria-hidden="true" /> Delete
              </button>
            )}
            <div className="ad-drawer__foot-actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={requestCloseDetail} disabled={saving}>
                Close
              </button>
              <button type="button" className="btn btn--primary btn--sm" onClick={saveBooking} disabled={saving || !selected}>
                {saving ? <Spinner size={15} aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </>
        }
      >
        {selected && (
          <div className="ad-detail">
            <div className="ad-detail__top">
              <Pill tone={STATUS_TONES[selected.status]}>{BOOKING_STATUS_LABELS[selected.status]}</Pill>
              <Pill tone="crimson">{BOOKING_CATEGORY_LABELS[selected.category]}</Pill>
              <span className="ad-detail__ref">Ref: {selected.reference}</span>
            </div>

            <section className="ad-detail__section" aria-labelledby="booking-contact">
              <h3 id="booking-contact" className="ad-detail__heading">
                Contact
              </h3>
              <dl className="ad-detail__facts">
                <div>
                  <dt>
                    <User size={14} aria-hidden="true" /> Name
                  </dt>
                  <dd>{selected.name}</dd>
                </div>
                <div>
                  <dt>
                    <Mail size={14} aria-hidden="true" /> Email
                  </dt>
                  <dd>
                    <a href={`mailto:${selected.email}`} className="text-link ad-detail__link">
                      {selected.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>
                    <Phone size={14} aria-hidden="true" /> Phone
                  </dt>
                  <dd>
                    <a href={`tel:${selected.phone}`} className="text-link ad-detail__link">
                      {selected.phone}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>
                    <Building2 size={14} aria-hidden="true" /> Organisation
                  </dt>
                  <dd>{selected.organisation || "—"}</dd>
                </div>
              </dl>
              <div className="ad-detail__quick">
                <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: your Hitboss SA enquiry (${selected.reference})`)}`} className="btn btn--ghost btn--sm">
                  <Mail size={14} aria-hidden="true" /> Reply by email
                </a>
                <a href={`tel:${selected.phone}`} className="btn btn--ghost btn--sm">
                  <Phone size={14} aria-hidden="true" /> Call
                </a>
              </div>
            </section>

            <section className="ad-detail__section" aria-labelledby="booking-event">
              <h3 id="booking-event" className="ad-detail__heading">
                Event details
              </h3>
              <dl className="ad-detail__facts">
                <div>
                  <dt>
                    <CalendarDays size={14} aria-hidden="true" /> Event date
                  </dt>
                  <dd>{selected.eventDate ? formatDate(selected.eventDate) : "Not specified"}</dd>
                </div>
                <div>
                  <dt>
                    <MapPin size={14} aria-hidden="true" /> Location
                  </dt>
                  <dd>{selected.eventLocation || "Not specified"}</dd>
                </div>
                <div>
                  <dt>
                    <Wallet size={14} aria-hidden="true" /> Budget
                  </dt>
                  <dd>{selected.budget || "Not provided"}</dd>
                </div>
              </dl>
            </section>

            <section className="ad-detail__section" aria-labelledby="booking-message">
              <h3 id="booking-message" className="ad-detail__heading">
                Message
              </h3>
              <p className="ad-detail__message">{selected.message}</p>
              {selected.consent && (
                <p className="ad-detail__consent">
                  <CheckCircle2 size={14} aria-hidden="true" /> The sender consented to being contacted about this enquiry.
                </p>
              )}
            </section>

            <section className="ad-detail__section" aria-labelledby="booking-manage">
              <h3 id="booking-manage" className="ad-detail__heading">
                Manage enquiry
              </h3>
              {detailError && (
                <div className="form-alert" role="alert">
                  <AlertCircle size={16} aria-hidden="true" /> <span>{detailError}</span>
                </div>
              )}
              <div className="ad-form__grid">
                <div className="field">
                  <label className="field__label" htmlFor="booking-status">
                    Status
                  </label>
                  <select
                    id="booking-status"
                    className="select"
                    value={draftStatus}
                    onChange={(event) => {
                      setDraftStatus(event.target.value as BookingStatus);
                      setDirty(true);
                    }}
                  >
                    {BOOKING_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p className="field__hint">Only the team sees this. “New” enquiries are highlighted on the overview.</p>
                </div>
                <div className="field field--full">
                  <label className="field__label" htmlFor="booking-notes">
                    Internal notes <span className="field__optional">optional</span>
                  </label>
                  <textarea
                    id="booking-notes"
                    className="textarea"
                    rows={4}
                    value={draftNotes}
                    placeholder="Private notes for the team — not shown on the website."
                    onChange={(event) => {
                      setDraftNotes(event.target.value);
                      setDirty(true);
                    }}
                  />
                  <p className="field__hint">Saved with the enquiry. Never shown publicly.</p>
                </div>
              </div>
            </section>

            <p className="ad-detail__stamp">
              <Clock size={14} aria-hidden="true" /> Last updated {formatDateTime(selected.updatedAt)}
            </p>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirmDiscard}
        title="Discard unsaved changes?"
        message="Your changes to this enquiry have not been saved."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmDiscard(false);
          setDirty(false);
          setDetailOpen(false);
        }}
        onCancel={() => setConfirmDiscard(false)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this enquiry?"
        message={
          <>
            Enquiry <strong>{selected?.reference}</strong> from <strong>{selected?.name}</strong> will be permanently deleted. This
            cannot be undone.
          </>
        }
        confirmLabel="Delete permanently"
        busy={deleting}
        onConfirm={removeBooking}
        onCancel={() => {
          if (!deleting) setConfirmDelete(false);
        }}
      />
    </div>
  );
}
