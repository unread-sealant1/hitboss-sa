import { ArrowDown, ArrowUpRight, Info } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { ReleaseCard } from "../components/ReleaseCard";
import { Reveal } from "../components/Reveal";
import { Seo, useSiteOrigin } from "../components/Seo";
import { useSite } from "../context/SiteContext";
import { useAsync } from "../hooks/useAsync";
import { cx, scrollToId } from "../lib/format";
import { listEvents, listMusic } from "../services/public";

function CtaLink({ url, label, className }: { url: string; label: string; className: string }) {
  if (/^https?:\/\//i.test(url)) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
        {label}
        <ArrowUpRight size={17} aria-hidden="true" />
      </a>
    );
  }
  return (
    <Link to={url} className={className}>
      {label}
      <ArrowUpRight size={17} aria-hidden="true" />
    </Link>
  );
}

/** Dedicated Lekompo Balcony Mix page: story, highlights, live editions and Balcony Mix releases. */
export function BalconyMixPage() {
  const origin = useSiteOrigin();
  const { settings } = useSite();
  const config = settings.balconyMix;

  const { data: events } = useAsync(
    (signal) => listEvents({ series: "lekompo_balcony_mix", limit: 12 }, signal),
    []
  );
  const { data: releases } = useAsync((signal) => listMusic({ q: "Lekompo Balcony Mix", limit: 6 }, signal), []);

  const ctaUrl = config.ctaUrl || "/book";
  const ctaLabel = config.ctaLabel || "Enquire about the next edition";
  const now = Date.now();

  const eventItems = useMemo(
    () =>
      (events?.items ?? []).slice().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [events]
  );
  const releaseItems = releases?.items ?? [];

  const jsonLd = {
    "@type": "CollectionPage",
    name: `${config.title || "Lekompo Balcony Mix"} — Hitboss SA`,
    description: config.subtitle || config.intro,
    url: `${origin}/lekompo-balcony-mix`,
    about: { "@type": "MusicGroup", name: "Hitboss SA", url: origin },
  };

  return (
    <>
      <Seo
        title={config.title || "Lekompo Balcony Mix"}
        description={config.subtitle || config.intro}
        image="/assets/images/balcony-night.jpg"
        path="/lekompo-balcony-mix"
        jsonLd={jsonLd}
      />

      <header className="balcony-hero">
        <div className="balcony-hero__bg" aria-hidden="true">
          <img src="/assets/images/balcony-night.jpg" alt="" loading="eager" decoding="async" />
        </div>
        <div className="balcony-hero__veil" aria-hidden="true" />
        <div className="container balcony-hero__inner">
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            {config.kicker || "A Hitboss SA platform"}
          </p>
          <h1 className="display-xl balcony-hero__title">{config.title || "Lekompo Balcony Mix"}</h1>
          {config.subtitle && <p className="serif-accent balcony-hero__subtitle">{config.subtitle}</p>}
          <div className="balcony-hero__actions">
            <button type="button" className="btn btn--primary btn--lg" onClick={() => scrollToId("balcony-story")}>
              Discover the story <ArrowDown size={17} aria-hidden="true" />
            </button>
            <CtaLink url={ctaUrl} label={ctaLabel} className="btn btn--ghost btn--lg" />
          </div>
        </div>
      </header>

      {/* ------------------------------- The story ------------------------------ */}
      <section className="section balcony-story" id="balcony-story">
        <div className="container">
          <div className="balcony-story__grid">
            <Reveal className="balcony-story__text">
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                What is {config.title || "Lekompo Balcony Mix"}?
              </p>
              <h2 className="display-md balcony-story__title">
                FROM THE BALCONY <em className="serif-accent">to the Rugby Field.</em>
              </h2>
              {config.intro && <p className="balcony-story__intro">{config.intro}</p>}
              {config.note && (
                <p className="balcony-story__note">
                  <Info size={16} aria-hidden="true" />
                  <span>{config.note}</span>
                </p>
              )}
              <div className="balcony-story__actions">
                <CtaLink url={ctaUrl} label={ctaLabel} className="btn btn--primary" />
                <Link to="/events" className="arrow-link">
                  View all events <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </Reveal>

            {config.highlights.length > 0 && (
              <Reveal className="balcony-story__highlights" delay={0.12}>
                <p className="balcony-story__highlights-title">The story so far</p>
                <ol className="balcony-highlights">
                  {config.highlights.map((item, index) => (
                    <li key={item} className="balcony-highlights__item">
                      <span className="balcony-highlights__num" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------- Editions ------------------------------ */}
      <section className="section section--paper balcony-editions" id="editions">
        <div className="container">
          <header className="section-head">
            <div>
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                Live editions
              </p>
              <h2 className="display-lg section-head__title">
                THE BALCONY <em className="serif-accent">goes live</em>
              </h2>
            </div>
            <Link to="/events" className="arrow-link section-head__link">
              All events <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </header>

          {eventItems.length === 0 ? (
            <p className="balcony-editions__empty">
              Editions of {config.title || "Lekompo Balcony Mix"} will be listed here as soon as dates are announced.
            </p>
          ) : (
            <div className="balcony-editions__list">
              {eventItems.map((event, index) => (
                <Reveal key={event.id} delay={index * 0.06}>
                  <EventCard event={event} past={new Date(event.date).getTime() < now} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------- On record ----------------------------- */}
      {releaseItems.length > 0 && (
        <section className="section balcony-records" id="balcony-releases">
          <div className="container">
            <header className="section-head">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow__mark" aria-hidden="true" />
                  On record
                </p>
                <h2 className="display-lg section-head__title">
                  THE SOUND <em className="serif-accent">on record</em>
                </h2>
              </div>
              <Link to="/music?q=Balcony%20Mix" className="arrow-link section-head__link">
                Browse music <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </header>
            <p className="lead balcony-records__lead">
              The Balcony Mix EPs — the recorded side of the platform, released alongside Janesh and Abi wa Mampela.
            </p>
            <div className="catalogue__grid">
              {releaseItems.map((release, index) => (
                <Reveal key={release.id} delay={index * 0.07}>
                  <ReleaseCard release={release} meta="type" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* --------------------------------- CTA --------------------------------- */}
      <section className={cx("section", "section--crimson", "balcony-cta")}>
        <div className="container balcony-cta__inner">
          <div>
            <p className="eyebrow booking-cta__eyebrow">
              <span className="eyebrow__mark booking-cta__mark" aria-hidden="true" />
              Partner with the platform
            </p>
            <h2 className="display-md balcony-cta__title">
              BRING THE BALCONY <em className="serif-accent">to your city.</em>
            </h2>
          </div>
          <div className="balcony-cta__side">
            <p className="lead balcony-cta__text">
              Promoters, brands and venues: enquire about hosting or partnering on the next edition.
            </p>
            <div className="balcony-cta__actions">
              <CtaLink url={ctaUrl} label={ctaLabel} className="btn btn--light btn--lg" />
              <Link to="/book?category=partnership" className="btn btn--ghost btn--lg">
                Partnership enquiry
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
