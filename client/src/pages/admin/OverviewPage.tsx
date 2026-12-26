import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  Disc3,
  ExternalLink,
  Images,
  Inbox,
  Mail,
  Milestone,
  Newspaper,
  RefreshCw,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../../components/Seo";
import { SmartImage } from "../../components/SmartImage";
import { ErrorState, Skeleton } from "../../components/Feedback";
import { Pill, AdminPageHead, type PillTone } from "../../components/admin/ui";
import { useAuth } from "../../context/AuthContext";
import { useAsync } from "../../hooks/useAsync";
import {
  BOOKING_CATEGORY_LABELS,
  BOOKING_STATUS_LABELS,
  EVENT_SERIES_LABELS,
  RELEASE_TYPE_LABELS,
} from "../../lib/constants";
import { cx, formatDate, formatDateShort, formatDateTime } from "../../lib/format";
import { getOverview } from "../../services/admin";
import type { BookingStatus, Overview } from "../../types";

const BOOKING_TONES: Record<BookingStatus, PillTone> = {
  new: "crimson",
  in_review: "warning",
  responded: "success",
  closed: "muted",
  spam: "danger",
};

interface MetricProps {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  to: string;
  accent?: boolean;
}

function Metric({ label, value, hint, icon: Icon, to, accent = false }: MetricProps) {
  return (
    <Link to={to} className={cx("ad-metric", accent && "ad-metric--accent")}>
      <span className="ad-metric__icon" aria-hidden="true">
        <Icon size={19} />
      </span>
      <span className="ad-metric__body">
        <span className="ad-metric__label">{label}</span>
        <span className="ad-metric__value">{value}</span>
        <span className="ad-metric__hint">{hint}</span>
      </span>
      <ArrowUpRight className="ad-metric__arrow" size={17} aria-hidden="true" />
    </Link>
  );
}

function OverviewSkeleton() {
  return (
    <div className="ad-overview-skeleton" role="status" aria-label="Loading overview">
      <div className="ad-metric-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="ad-overview-skeleton__metric" />
        ))}
      </div>
      <Skeleton className="ad-overview-skeleton__panel" />
      <div className="ad-overview-cols">
        <Skeleton className="ad-overview-skeleton__panel" />
        <Skeleton className="ad-overview-skeleton__panel" />
      </div>
    </div>
  );
}

export function OverviewPage() {
  const { token, admin } = useAuth();
  const { data, loading, error, reload } = useAsync<Overview>((signal) => getOverview(token ?? "", signal), [token]);

  const firstName = admin?.name?.split(" ")[0] ?? "there";

  if (error && !data) {
    return (
      <div className="ad-page">
        <AdminPageHead eyebrow="Studio" title="Overview" />
        <ErrorState title="Unable to load the overview" message={error} onRetry={reload} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="ad-page">
        <AdminPageHead eyebrow="Studio" title="Overview" description="Loading the latest snapshot of the website…" />
        <OverviewSkeleton />
      </div>
    );
  }

  const { content, bookings, subscribers, recentBookings, recentSubscribers, upcomingEvents, latestReleases } = data;

  const libraryRows: Array<{ label: string; icon: LucideIcon; to: string; value: string; note: string }> = [
    {
      label: "Music releases",
      icon: Disc3,
      to: "/admin/music",
      value: `${content.releases.total}`,
      note: `${content.releases.published} published · ${content.releases.drafts} drafts`,
    },
    {
      label: "Productions",
      icon: SlidersHorizontal,
      to: "/admin/productions",
      value: `${content.productions.total}`,
      note: `${content.productions.published} published`,
    },
    {
      label: "Collaborators",
      icon: Users,
      to: "/admin/collaborators",
      value: `${content.collaborators.total}`,
      note: "Artists and creatives",
    },
    {
      label: "Events",
      icon: CalendarDays,
      to: "/admin/events",
      value: `${content.events.total}`,
      note: `${content.events.upcoming} upcoming · ${Math.max(0, content.events.total - content.events.upcoming)} past or inactive`,
    },
    {
      label: "Media items",
      icon: Images,
      to: "/admin/media",
      value: `${content.media.total}`,
      note: "Images and videos in the gallery",
    },
    {
      label: "Press items",
      icon: Newspaper,
      to: "/admin/press",
      value: `${content.press.total}`,
      note: "Interviews, features and news",
    },
    {
      label: "Career milestones",
      icon: Milestone,
      to: "/admin/milestones",
      value: `${content.milestones.total}`,
      note: "Timeline entries on the About page",
    },
  ];

  return (
    <div className="ad-page">
      <Seo title="Admin overview" noIndex />
      <AdminPageHead
        eyebrow="Studio"
        title="Overview"
        description={`Welcome back, ${firstName}. Here is a live snapshot of what is happening on the Hitboss SA website.`}
        actions={
          <>
            <span className="ad-updated">Updated {formatDateTime(data.generatedAt)}</span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={reload} disabled={loading}>
              <RefreshCw size={15} className={loading ? "spin" : undefined} aria-hidden="true" />
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </>
        }
      />

      <div className="ad-metric-grid">
        <Metric
          label="New booking enquiries"
          value={bookings.new}
          hint={`${bookings.total} ${bookings.total === 1 ? "enquiry" : "enquiries"} in total`}
          icon={Inbox}
          to="/admin/bookings?status=new"
          accent={bookings.new > 0}
        />
        <Metric
          label="Newsletter subscribers"
          value={subscribers.subscribed}
          hint={`${subscribers.unsubscribed} unsubscribed`}
          icon={Mail}
          to="/admin/subscribers"
        />
        <Metric
          label="Published releases"
          value={content.releases.published}
          hint={`${content.releases.drafts} ${content.releases.drafts === 1 ? "draft" : "drafts"} · ${content.releases.total} total`}
          icon={Disc3}
          to="/admin/music"
        />
        <Metric
          label="Upcoming events"
          value={content.events.upcoming}
          hint={`${content.events.total} ${content.events.total === 1 ? "event" : "events"} in total`}
          icon={CalendarDays}
          to="/admin/events"
        />
      </div>

      <div className="ad-notice ad-notice--info">
        <AlertCircle size={16} aria-hidden="true" />
        <p>
          These figures are live counts from the website’s own database. No third-party analytics or tracking scripts are
          connected to the site.
        </p>
      </div>

      <section className="ad-panel" aria-labelledby="overview-library">
        <div className="ad-panel__head">
          <h2 id="overview-library" className="ad-panel__title">
            Content library
          </h2>
          <span className="ad-panel__count">Jump straight into a collection</span>
        </div>
        <ul className="ad-library">
          {libraryRows.map((row) => (
            <li key={row.label}>
              <Link to={row.to} className="ad-library__row">
                <span className="ad-library__icon" aria-hidden="true">
                  <row.icon size={18} />
                </span>
                <span className="ad-library__text">
                  <span className="ad-library__label">{row.label}</span>
                  <span className="ad-library__note">{row.note}</span>
                </span>
                <span className="ad-library__value">{row.value}</span>
                <ArrowUpRight className="ad-library__arrow" size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="ad-overview-cols">
        <section className="ad-panel" aria-labelledby="overview-bookings">
          <div className="ad-panel__head">
            <h2 id="overview-bookings" className="ad-panel__title">
              Recent booking enquiries
            </h2>
            <Link to="/admin/bookings" className="text-link ad-panel__link">
              All bookings <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="ad-empty-line">No booking enquiries have been submitted yet.</p>
          ) : (
            <ul className="ad-mini-list">
              {recentBookings.map((booking) => (
                <li key={booking.id} className="ad-mini-list__item">
                  <div className="ad-mini-list__main">
                    <p className="ad-mini-list__title">{booking.name}</p>
                    <p className="ad-mini-list__sub">
                      {BOOKING_CATEGORY_LABELS[booking.category]} · {booking.reference}
                    </p>
                  </div>
                  <div className="ad-mini-list__side">
                    <Pill tone={BOOKING_TONES[booking.status]}>{BOOKING_STATUS_LABELS[booking.status]}</Pill>
                    <span className="ad-mini-list__meta">{formatDateShort(booking.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ad-panel" aria-labelledby="overview-subscribers">
          <div className="ad-panel__head">
            <h2 id="overview-subscribers" className="ad-panel__title">
              Recent subscribers
            </h2>
            <Link to="/admin/subscribers" className="text-link ad-panel__link">
              All subscribers <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {recentSubscribers.length === 0 ? (
            <p className="ad-empty-line">No newsletter subscribers yet.</p>
          ) : (
            <ul className="ad-mini-list">
              {recentSubscribers.map((subscriber) => (
                <li key={subscriber.id} className="ad-mini-list__item">
                  <div className="ad-mini-list__main">
                    <p className="ad-mini-list__title ad-mini-list__title--email">{subscriber.email}</p>
                    <p className="ad-mini-list__sub">Source: {subscriber.source || "website"}</p>
                  </div>
                  <div className="ad-mini-list__side">
                    <Pill tone={subscriber.status === "subscribed" ? "success" : "muted"}>
                      {subscriber.status === "subscribed" ? "Subscribed" : "Unsubscribed"}
                    </Pill>
                    <span className="ad-mini-list__meta">{formatDateShort(subscriber.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="ad-overview-cols">
        <section className="ad-panel" aria-labelledby="overview-events">
          <div className="ad-panel__head">
            <h2 id="overview-events" className="ad-panel__title">
              Upcoming events
            </h2>
            <Link to="/admin/events" className="text-link ad-panel__link">
              Manage events <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="ad-empty-line">
              No upcoming events are published — the public site shows the “no upcoming dates” message and the most recent
              event. Add an event when a date is confirmed.
            </p>
          ) : (
            <ul className="ad-mini-list">
              {upcomingEvents.map((event) => (
                <li key={event.id} className="ad-mini-list__item">
                  <div className="ad-mini-list__main">
                    <p className="ad-mini-list__title">{event.title}</p>
                    <p className="ad-mini-list__sub">
                      {EVENT_SERIES_LABELS[event.series]} · {[event.venue, event.city].filter(Boolean).join(", ") || "Venue TBC"}
                    </p>
                  </div>
                  <div className="ad-mini-list__side">
                    <Pill tone="crimson">{formatDateShort(event.date)}</Pill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ad-panel" aria-labelledby="overview-releases">
          <div className="ad-panel__head">
            <h2 id="overview-releases" className="ad-panel__title">
              Latest releases
            </h2>
            <Link to="/admin/music" className="text-link ad-panel__link">
              Manage music <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {latestReleases.length === 0 ? (
            <p className="ad-empty-line">No published releases yet.</p>
          ) : (
            <ul className="ad-mini-list">
              {latestReleases.map((release) => (
                <li key={release.id} className="ad-mini-list__item">
                  <div className="ad-mini-list__main ad-mini-list__main--thumb">
                    <span className="ad-thumb ad-thumb--sm">
                      <SmartImage src={release.coverArtwork} alt="" fallbackLabel={release.title} />
                    </span>
                    <span className="ad-mini-list__text">
                      <p className="ad-mini-list__title">{release.title}</p>
                      <p className="ad-mini-list__sub">
                        {RELEASE_TYPE_LABELS[release.releaseType]} · {formatDate(release.releaseDate)}
                      </p>
                    </span>
                  </div>
                  <div className="ad-mini-list__side">
                    {release.featured ? (
                      <Pill tone="crimson">Featured</Pill>
                    ) : (
                      <a
                        href={`/music/${release.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ad-iconbtn"
                        aria-label={`View ${release.title} on the public website`}
                        title="View on website"
                      >
                        <ExternalLink size={15} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
