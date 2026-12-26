import { ArrowDown, ArrowUpRight, CalendarDays, History } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { EmptyState, ErrorState, Skeleton } from "../components/Feedback";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { Reveal } from "../components/Reveal";
import { Seo, useSiteOrigin } from "../components/Seo";
import { useSite } from "../context/SiteContext";
import { useAsync } from "../hooks/useAsync";
import { cx, scrollToId } from "../lib/format";
import { listEvents } from "../services/public";

const PAGE_SIZE = 12;

function eventStatusUrl(status: string): string {
  if (status === "cancelled") return "https://schema.org/EventCancelled";
  if (status === "postponed") return "https://schema.org/EventPostponed";
  return "https://schema.org/EventScheduled";
}

/** Events page: upcoming and past appearances with structured Event data. */
export function EventsPage() {
  const origin = useSiteOrigin();
  const { settings } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const scope: "upcoming" | "past" = searchParams.get("scope") === "past" ? "past" : "upcoming";
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useAsync(
    (signal) => listEvents({ scope, page, limit: PAGE_SIZE }, signal),
    [scope, page]
  );

  const items = data?.items ?? [];
  const now = Date.now();

  const changeScope = (next: "upcoming" | "past") => {
    if (next === scope) return;
    setPage(1);
    setSearchParams(next === "past" ? { scope: "past" } : {}, { replace: true });
  };

  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("events-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jsonLd = useMemo(() => {
    if (!items.length) return null;
    return items.map((event) => ({
      "@type": "Event",
      name: event.title,
      startDate: event.date,
      ...(event.endDate ? { endDate: event.endDate } : {}),
      eventStatus: eventStatusUrl(event.eventStatus),
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      description: event.description || `${event.title} — live event details on the official Hitboss SA website.`,
      url: event.ticketUrl || `${origin}/events`,
      image: event.posterImage && /^https?:\/\//i.test(event.posterImage) ? event.posterImage : undefined,
      location: {
        "@type": "Place",
        name: event.venue || event.city || "Venue to be announced",
        address: {
          "@type": "PostalAddress",
          addressLocality: event.city,
          addressRegion: event.province,
          addressCountry: event.country || "ZA",
        },
      },
      performer: { "@type": "MusicGroup", name: "Hitboss SA" },
      organizer: { "@type": "Organization", name: "Hitboss SA", url: origin },
    }));
  }, [items, origin]);

  return (
    <>
      <Seo
        title="Events"
        description="Upcoming appearances and past editions — Lekompo Balcony Mix events, festival appearances and live dates announced by Hitboss SA."
        image="/assets/images/crowd-live.jpg"
        path="/events"
        jsonLd={jsonLd}
      />

      <PageHeader
        eyebrow="Events"
        title={
          <>
            LIVE &amp; <em className="serif-accent">in person</em>
          </>
        }
        lead="Lekompo Balcony Mix editions, appearances and announcements. Every date listed here is published by the official Hitboss SA team."
        image="/assets/images/crowd-live.jpg"
        aside={<span className="page-head__meta">{settings.site.location}</span>}
      />

      <section className="section section--paper events-page">
        <div className="container">
          <div className="tabs" role="group" aria-label="Filter events by timeframe">
            <button
              type="button"
              className={cx("tab", scope === "upcoming" && "is-active")}
              aria-pressed={scope === "upcoming"}
              onClick={() => changeScope("upcoming")}
            >
              <CalendarDays size={16} aria-hidden="true" /> Upcoming
            </button>
            <button
              type="button"
              className={cx("tab", scope === "past" && "is-active")}
              aria-pressed={scope === "past"}
              onClick={() => changeScope("past")}
            >
              <History size={16} aria-hidden="true" /> Past events
            </button>
          </div>

          <div id="events-panel" aria-busy={loading}>
            {error && !data ? (
              <ErrorState title="Events could not load" message={error} onRetry={reload} />
            ) : !data ? (
              <div className="events-page__list" aria-hidden="true">
                {Array.from({ length: 2 }, (_, index) => (
                  <div className="event-skeleton" key={index}>
                    <Skeleton className="event-skeleton__date" />
                    <div className="event-skeleton__body">
                      <Skeleton className="skeleton-card__line" />
                      <Skeleton className="skeleton-card__line skeleton-card__line--wide" />
                      <Skeleton className="skeleton-card__line" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              scope === "upcoming" ? (
                <div className="events-empty">
                  <p className="appearances__empty-kicker">Next dates</p>
                  <h2 className="appearances__empty-title">
                    No upcoming dates have been announced <em className="serif-accent">— yet.</em>
                  </h2>
                  <p className="appearances__empty-text">
                    {settings.site.availabilityNote ||
                      "For performance bookings, music production, artist collaborations and event partnerships, use the booking desk."}
                  </p>
                  <div className="appearances__empty-actions">
                    <Link to="/book" className="btn btn--dark">
                      Book Hitboss <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                    <button type="button" className="btn btn--outline-dark" onClick={() => scrollToId("site-footer")}>
                      Get date announcements <ArrowDown size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <button type="button" className="text-link events-empty__link" onClick={() => changeScope("past")}>
                    Looking for past editions? View the archive <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <EmptyState title="No past events yet" message="Past editions and appearances will be archived here.">
                  <button type="button" className="btn btn--outline-dark btn--sm" onClick={() => changeScope("upcoming")}>
                    View upcoming events
                  </button>
                </EmptyState>
              )
            ) : (
              <>
                <div className={cx("events-page__list", loading && "is-refreshing")}>
                  {items.map((event, index) => {
                    const isPast = scope === "past" || new Date(event.date).getTime() < now;
                    return (
                      <Reveal key={event.id} delay={index * 0.05}>
                        <EventCard event={event} past={isPast} />
                      </Reveal>
                    );
                  })}
                </div>
                <Pagination
                  page={data.meta.page}
                  totalPages={data.meta.totalPages}
                  onChange={changePage}
                  label="Event pages"
                />
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
