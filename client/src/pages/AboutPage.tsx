import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorState, PageLoader } from "../components/Feedback";
import { PageHeader } from "../components/PageHeader";
import { Reveal } from "../components/Reveal";
import { Seo, absoluteUrl, useSiteOrigin } from "../components/Seo";
import { SmartImage } from "../components/SmartImage";
import { useSite } from "../context/SiteContext";
import { useAsync } from "../hooks/useAsync";
import { MILESTONE_CATEGORY_LABELS, VERIFICATION_LABELS } from "../lib/constants";
import { cx } from "../lib/format";
import { getBiography, listMilestones } from "../services/public";
import type { Biography, CareerMilestone, MilestoneCategory } from "../types";

const ALL_CATEGORIES = Object.keys(MILESTONE_CATEGORY_LABELS) as MilestoneCategory[];

function BioBlock({ section, index }: { section: Biography["paragraphs"][number]; index: number }) {
  return (
    <div className="bio-block">
      <div className="bio-block__head">
        <span className="bio-block__num" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        {section.heading && <h3 className="bio-block__heading">{section.heading}</h3>}
      </div>
      {section.body && <p className="bio-block__body">{section.body}</p>}
    </div>
  );
}

/** About page: sourced biography, fact sheet, press sources and an interactive career timeline. */
export function AboutPage() {
  const { settings, socials } = useSite();
  const origin = useSiteOrigin();
  const { data, loading, error, reload } = useAsync(async (signal) => {
    const [bio, milestones] = await Promise.all([getBiography(signal), listMilestones(signal)]);
    return { bio, milestones };
  }, []);

  const [category, setCategory] = useState<"all" | MilestoneCategory>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const bio = data?.bio ?? null;
  const milestones = useMemo(() => data?.milestones ?? [], [data]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<MilestoneCategory, number>();
    for (const milestone of milestones) counts.set(milestone.category, (counts.get(milestone.category) ?? 0) + 1);
    return counts;
  }, [milestones]);

  const presentCategories = useMemo(() => ALL_CATEGORIES.filter((cat) => categoryCounts.has(cat)), [categoryCounts]);

  const filtered = useMemo(
    () => (category === "all" ? milestones : milestones.filter((milestone) => milestone.category === category)),
    [milestones, category]
  );

  const selected: CareerMilestone | null = filtered.find((milestone) => milestone.id === selectedId) ?? filtered[0] ?? null;
  const selectedIndex = selected ? filtered.findIndex((milestone) => milestone.id === selected.id) : -1;

  const step = (delta: number) => {
    if (!filtered.length || selectedIndex < 0) return;
    const next = filtered[(selectedIndex + delta + filtered.length) % filtered.length];
    setSelectedId(next.id);
  };

  const changeCategory = (next: "all" | MilestoneCategory) => {
    setCategory(next);
    setSelectedId(null);
  };

  const jsonLd = useMemo(() => {
    if (!bio) return null;
    return {
      "@type": "ProfilePage",
      mainEntity: {
        "@type": "Person",
        name: settings.site.artistName || "Clarence Mangena",
        alternateName: ["Hitboss SA", "Hitboss RSA"],
        jobTitle: ["Music producer", "DJ", "Attorney"],
        description: bio.subheadline || bio.headline,
        image: absoluteUrl(bio.image || "/assets/images/og-image.jpg", origin),
        url: `${origin}/about`,
        homeLocation: { "@type": "Place", name: "Polokwane, Limpopo, South Africa" },
        sameAs: socials.map((social) => social.url),
      },
    };
  }, [bio, origin, settings.site.artistName, socials]);

  if (loading && !data) return <PageLoader label="Loading biography" />;

  if (error && !data) {
    return (
      <div className="page-fallback">
        <Seo title="About" noIndex />
        <ErrorState title="The biography could not load" message={error} onRetry={reload} />
      </div>
    );
  }

  if (!bio) return null;

  const leadParagraphs = bio.paragraphs.slice(0, 2);
  const restParagraphs = bio.paragraphs.slice(2);

  return (
    <>
      <Seo
        title="About"
        description={bio.subheadline || bio.headline}
        image={bio.image}
        type="profile"
        path="/about"
        jsonLd={jsonLd}
      />

      <PageHeader
        eyebrow="About Hitboss SA"
        title={
          <>
            CLARENCE <em className="serif-accent">Mangena</em>
          </>
        }
        lead={settings.site.subTagline}
        image="/assets/images/artist-hero.jpg"
        aside={<span className="page-head__meta">{settings.site.location}</span>}
      />

      {/* ------------------------------ Biography ------------------------------ */}
      <section className="section bio" id="biography">
        <div className="container">
          <div className="bio__intro">
            <Reveal>
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                Biography
              </p>
              <h2 className="display-md bio__headline">{bio.headline}</h2>
            </Reveal>
            <Reveal delay={0.1} className="bio__intro-right">
              {bio.subheadline && <p className="bio__subheadline">{bio.subheadline}</p>}
              {bio.introduction && <p className="bio__introduction">{bio.introduction}</p>}
            </Reveal>
          </div>

          <div className="bio__layout">
            <div className="bio__main">
              {leadParagraphs.map((section, index) => (
                <Reveal key={`${section.heading}-${index}`}>
                  <BioBlock section={section} index={index} />
                </Reveal>
              ))}

              {bio.pullQuote.text && (
                <Reveal>
                  <blockquote className="pull-quote">
                    <span className="pull-quote__mark" aria-hidden="true">
                      “
                    </span>
                    <p className="pull-quote__text serif-accent">{bio.pullQuote.text}</p>
                    {bio.pullQuote.attribution && (
                      <footer className="pull-quote__attribution">— {bio.pullQuote.attribution}</footer>
                    )}
                  </blockquote>
                </Reveal>
              )}

              {restParagraphs.map((section, index) => (
                <Reveal key={`${section.heading}-${index + 2}`}>
                  <BioBlock section={section} index={index + 2} />
                </Reveal>
              ))}
            </div>

            <aside className="bio__aside">
              <Reveal className="bio__aside-sticky">
                <figure className="bio__figure">
                  <SmartImage
                    src={bio.image}
                    alt="Hitboss SA (Clarence Mangena) — official promotional portrait"
                    fallbackLabel="Hitboss SA"
                  />
                  <figcaption>Official promotional portrait of Hitboss SA. Photographer credit pending.</figcaption>
                </figure>

                {bio.facts.length > 0 && (
                  <div className="factsheet">
                    <h3 className="factsheet__title">Fact sheet</h3>
                    <dl className="factsheet__list">
                      {bio.facts.map((fact) => (
                        <div key={fact.label} className="factsheet__row">
                          <dt>{fact.label}</dt>
                          <dd>{fact.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                <div className="bio-sources" id="sources">
                  <div className="bio-sources__head">
                    <h3 className="factsheet__title">Sources &amp; verification</h3>
                    <span className="badge badge--crimson">{VERIFICATION_LABELS[bio.verificationStatus]}</span>
                  </div>
                  {bio.sources.length > 0 && (
                    <ul className="bio-sources__list">
                      {bio.sources.map((source) => (
                        <li key={source.url}>
                          <a href={source.url} target="_blank" rel="noopener noreferrer">
                            {source.label}
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {bio.verificationNote && <p className="bio-sources__note">{bio.verificationNote}</p>}
                </div>
              </Reveal>
            </aside>
          </div>
        </div>
      </section>

      {/* --------------------------- Career timeline --------------------------- */}
      <section className="section section--charcoal timeline-section" id="timeline">
        <div className="container">
          <header className="section-head">
            <div>
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                Career timeline
              </p>
              <h2 className="display-lg section-head__title">
                THE JOURNEY <em className="serif-accent">so far</em>
              </h2>
            </div>
            <p className="timeline-section__aside">
              {milestones.length} milestones · compiled from press coverage and official catalogue metadata
            </p>
          </header>

          {milestones.length === 0 ? (
            <ErrorState compact title="Timeline coming soon" message="Career milestones will be published here." />
          ) : (
            <div className="timeline">
              <div className="chips chips--scroll timeline__filters" role="group" aria-label="Filter milestones by category">
                <button
                  type="button"
                  className={cx("chip", category === "all" && "is-active")}
                  aria-pressed={category === "all"}
                  onClick={() => changeCategory("all")}
                >
                  All <span className="chip__count">{milestones.length}</span>
                </button>
                {presentCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={cx("chip", category === cat && "is-active")}
                    aria-pressed={category === cat}
                    onClick={() => changeCategory(cat)}
                  >
                    {MILESTONE_CATEGORY_LABELS[cat]} <span className="chip__count">{categoryCounts.get(cat)}</span>
                  </button>
                ))}
              </div>

              <div className="timeline__layout">
                <ol className="timeline__list" aria-label="Career milestones">
                  {filtered.map((milestone) => {
                    const active = selected?.id === milestone.id;
                    return (
                      <li key={milestone.id}>
                        <button
                          type="button"
                          className={cx("timeline__item", active && "is-active")}
                          onClick={() => setSelectedId(milestone.id)}
                          aria-pressed={active}
                        >
                          <span className="timeline__year">{milestone.year}</span>
                          <span className="timeline__dot" aria-hidden="true" />
                          <span className="timeline__item-body">
                            <span className="timeline__item-cat">{MILESTONE_CATEGORY_LABELS[milestone.category]}</span>
                            <span className="timeline__item-title">{milestone.title}</span>
                          </span>
                          <ChevronRight className="timeline__item-arrow" size={18} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ol>

                {selected && (
                  <div className="timeline__detail" aria-live="polite">
                    <div className="timeline__detail-top">
                      <span className="timeline__detail-year" aria-hidden="true">
                        {selected.year}
                      </span>
                      <div className="timeline__detail-nav">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => step(-1)}
                          aria-label="Previous milestone"
                          disabled={filtered.length < 2}
                        >
                          <ChevronLeft size={18} aria-hidden="true" />
                        </button>
                        <span className="timeline__detail-count">
                          {String(selectedIndex + 1).padStart(2, "0")} / {String(filtered.length).padStart(2, "0")}
                        </span>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => step(1)}
                          aria-label="Next milestone"
                          disabled={filtered.length < 2}
                        >
                          <ChevronRight size={18} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <span className="badge badge--crimson">{MILESTONE_CATEGORY_LABELS[selected.category]}</span>
                    <h3 className="timeline__detail-title">{selected.title}</h3>
                    <p className="timeline__detail-text">{selected.description}</p>
                    <div className="timeline__detail-foot">
                      {selected.sourceUrl && (
                        <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                          Read the source <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                      {selected.verificationStatus !== "verified" && (
                        <span className="timeline__detail-status">{VERIFICATION_LABELS[selected.verificationStatus]}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* -------------------------------- CTA --------------------------------- */}
      <section className="section about-cta">
        <div className="container about-cta__inner">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Work with Hitboss SA
            </p>
            <h2 className="display-md about-cta__title">
              STUDIO, STAGE <em className="serif-accent">or both.</em>
            </h2>
          </div>
          <div className="about-cta__side">
            <p className="lead">
              Performance bookings, production work, collaborations and event partnerships all go through the booking
              desk.
            </p>
            <Link to="/book" className="btn btn--primary">
              Start a booking enquiry
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
