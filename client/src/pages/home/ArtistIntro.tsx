import { ArrowUpRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal } from "../../components/Reveal";
import { useSite } from "../../context/SiteContext";
import { useAsync } from "../../hooks/useAsync";
import { truncate } from "../../lib/format";
import { getBiography } from "../../services/public";

/** Artist introduction: biography-led text column paired with the official portrait and studio artwork. */
export function ArtistIntro() {
  const { settings } = useSite();
  const { data: bio } = useAsync((signal) => getBiography(signal), []);
  const site = settings.site;

  const nameParts = (site.artistName || "Clarence Mangena").trim().split(/\s+/);
  const firstName = nameParts[0] ?? "";
  const lastName = nameParts.slice(1).join(" ");

  const quickFacts = bio?.facts?.slice(0, 3) ?? [];

  return (
    <section className="section section--charcoal artist-intro" id="about-hitboss">
      <div className="container">
        <div className="artist-intro__grid">
          <Reveal className="artist-intro__text">
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              The artist
            </p>
            <h2 className="display-lg artist-intro__title">
              {firstName} <em className="serif-accent">{lastName || "Mangena"}</em>
            </h2>
            {bio?.headline && <p className="artist-intro__tagline">{bio.headline}</p>}

            <p className="lead artist-intro__lead">
              {bio?.subheadline || site.subTagline}
            </p>
            {bio?.introduction && <p className="artist-intro__body">{truncate(bio.introduction, 300)}</p>}

            {quickFacts.length > 0 && (
              <dl className="artist-intro__facts">
                {quickFacts.map((fact) => (
                  <div key={fact.label} className="artist-intro__fact">
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <Link to="/about" className="btn btn--ghost artist-intro__cta">
              Read the full story
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </Reveal>

          <Reveal className="artist-intro__visual" delay={0.15}>
            <figure className="artist-intro__figure artist-intro__figure--main">
              <img
                src="/assets/images/artist-portrait.jpg"
                alt="Hitboss SA (Clarence Mangena) — official portrait"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <figure className="artist-intro__figure artist-intro__figure--small">
              <img src="/assets/images/studio-detail.jpg" alt="Detail of studio production equipment" loading="lazy" decoding="async" />
            </figure>
            <div className="artist-intro__card">
              <MapPin size={16} aria-hidden="true" />
              <div>
                <span className="artist-intro__card-label">Based in</span>
                <span className="artist-intro__card-value">{site.location || "Polokwane, Limpopo, South Africa"}</span>
              </div>
            </div>
            <span className="artist-intro__block" aria-hidden="true" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
