import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { EventCard } from "../../components/EventCard";
import { Reveal } from "../../components/Reveal";
import { scrollToId } from "../../lib/format";
import type { MusicEvent, SiteConfig } from "../../types";

interface UpcomingAppearancesProps {
  upcoming: MusicEvent[];
  recent: MusicEvent[];
  site: SiteConfig;
}

/** Upcoming dates on a light "paper" canvas; elegant empty state when nothing is announced. */
export function UpcomingAppearances({ upcoming, recent, site }: UpcomingAppearancesProps) {
  const latestPast = recent[0] ?? null;

  return (
    <section className="section section--paper appearances" id="events">
      <div className="container">
        <header className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Live &amp; in person
            </p>
            <h2 className="display-lg section-head__title">
              UPCOMING <em className="serif-accent">appearances</em>
            </h2>
          </div>
          <Link to="/events" className="arrow-link section-head__link">
            All events <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>

        {upcoming.length > 0 ? (
          <div className="appearances__list">
            {upcoming.map((event, index) => (
              <Reveal key={event.id} delay={index * 0.06}>
                <EventCard event={event} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="appearances__empty">
            <Reveal className="appearances__empty-main">
              <p className="appearances__empty-kicker">Next dates</p>
              <h3 className="appearances__empty-title">
                No upcoming dates have been announced <em className="serif-accent">— yet.</em>
              </h3>
              <p className="appearances__empty-text">
                {site.availabilityNote ||
                  "For performance bookings, music production, artist collaborations and event partnerships, use the booking desk."}
              </p>
              <div className="appearances__empty-actions">
                <Link to="/book" className="btn btn--dark">
                  Book Hitboss
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <button type="button" className="btn btn--outline-dark" onClick={() => scrollToId("site-footer")}>
                  Get date announcements
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="appearances__empty-hint">
                New dates are announced on social media and through the newsletter — never miss an edition.
              </p>
            </Reveal>

            {latestPast && (
              <Reveal className="appearances__recent" delay={0.12}>
                <p className="appearances__recent-label">Latest edition</p>
                <EventCard event={latestPast} past />
                <Link to="/events?scope=past" className="text-link">
                  See past events <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </Reveal>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
