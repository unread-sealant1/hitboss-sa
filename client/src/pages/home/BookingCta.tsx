import { ArrowUpRight, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal } from "../../components/Reveal";
import { BOOKING_CATEGORY_DESCRIPTIONS, BOOKING_CATEGORY_LABELS } from "../../lib/constants";
import type { BookingCategory, SiteConfig } from "../../types";

interface BookingCtaProps {
  site: SiteConfig;
}

const CTA_CATEGORIES: BookingCategory[] = ["performance", "production", "collaboration", "partnership"];

/** Closing crimson call-to-action for bookings and partnerships. */
export function BookingCta({ site }: BookingCtaProps) {
  return (
    <section className="section section--crimson booking-cta" id="book">
      <div className="container">
        <div className="booking-cta__grid">
          <Reveal className="booking-cta__main">
            <p className="eyebrow booking-cta__eyebrow">
              <span className="eyebrow__mark booking-cta__mark" aria-hidden="true" />
              Booking desk
            </p>
            <h2 className="display-lg booking-cta__title">
              LET&apos;S BUILD <em className="serif-accent">what&apos;s next.</em>
            </h2>
            <p className="booking-cta__text">
              {site.availabilityNote ||
                "For performance bookings, music production, artist collaborations and event partnerships, use the booking desk."}
            </p>
            <div className="booking-cta__actions">
              <Link to="/book" className="btn btn--light btn--lg">
                Book Hitboss
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
              {site.bookingEmail && (
                <a href={`mailto:${site.bookingEmail}`} className="btn btn--ghost btn--lg booking-cta__email">
                  <Mail size={17} aria-hidden="true" />
                  {site.bookingEmail}
                </a>
              )}
            </div>
            {site.location && <p className="booking-cta__location">{site.location}</p>}
          </Reveal>

          <Reveal className="booking-cta__types" delay={0.12}>
            <ul>
              {CTA_CATEGORIES.map((category, index) => (
                <li key={category}>
                  <Link to={`/book?category=${category}`} className="booking-cta__type">
                    <span className="booking-cta__type-num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="booking-cta__type-body">
                      <span className="booking-cta__type-label">{BOOKING_CATEGORY_LABELS[category]}</span>
                      <span className="booking-cta__type-desc">{BOOKING_CATEGORY_DESCRIPTIONS[category]}</span>
                    </span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
