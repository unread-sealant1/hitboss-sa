import { ArrowUpRight, MapPin } from "lucide-react";
import { EVENT_SERIES_LABELS, EVENT_STATUS_LABELS } from "../lib/constants";
import { cx, dateParts, formatDate } from "../lib/format";
import type { MusicEvent } from "../types";

interface EventCardProps {
  event: MusicEvent;
  past?: boolean;
}

/** Editorial event listing used on the home page and the Events page. Designed for light surfaces. */
export function EventCard({ event, past = false }: EventCardProps) {
  const parts = dateParts(event.date);
  const place = [event.venue, event.city, event.province, event.country].filter(Boolean).join(", ");
  const showTickets = Boolean(event.ticketUrl) && !past && event.eventStatus === "scheduled";

  return (
    <article className={cx("event-card", past && "event-card--past")}>
      <div className="event-card__date" aria-hidden="true">
        <span className="event-card__day">{parts.day}</span>
        <span className="event-card__month">
          {parts.month} {parts.year}
        </span>
      </div>

      <div className="event-card__body">
        <div className="event-card__tags">
          <span className="badge badge--dark">{EVENT_SERIES_LABELS[event.series]}</span>
          {past && <span className="badge badge--dark">Past event</span>}
          {event.eventStatus !== "scheduled" && (
            <span className="badge badge--crimson">{EVENT_STATUS_LABELS[event.eventStatus]}</span>
          )}
        </div>
        <h3 className="event-card__title">{event.title}</h3>
        <p className="event-card__when">
          <time dateTime={event.date}>{formatDate(event.date)}</time>
        </p>
        {place && (
          <p className="event-card__where">
            <MapPin size={15} aria-hidden="true" />
            <span>{place}</span>
          </p>
        )}
        {event.description && <p className="event-card__desc">{event.description}</p>}
      </div>

      {showTickets && (
        <div className="event-card__side">
          <a href={event.ticketUrl} target="_blank" rel="noopener noreferrer" className="btn btn--outline-dark btn--sm">
            Tickets &amp; info
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      )}
    </article>
  );
}
