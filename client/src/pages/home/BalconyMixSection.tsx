import { ArrowRight, ArrowUpRight, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal } from "../../components/Reveal";
import type { BalconyMixConfig } from "../../types";

interface BalconyMixSectionProps {
  config: BalconyMixConfig;
}

function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** Full-bleed feature for the Lekompo Balcony Mix platform and event series. */
export function BalconyMixSection({ config }: BalconyMixSectionProps) {
  const ctaUrl = config.ctaUrl || "/book";
  const ctaLabel = config.ctaLabel || "Enquire about the next edition";

  return (
    <section className="balcony-feature" id="balcony-mix" aria-labelledby="balcony-feature-title">
      <div className="balcony-feature__bg" aria-hidden="true">
        <img src="/assets/images/balcony-night.jpg" alt="" loading="lazy" decoding="async" />
      </div>
      <div className="balcony-feature__veil" aria-hidden="true" />

      <div className="container balcony-feature__inner">
        <div className="balcony-feature__main">
          <Reveal>
            <p className="eyebrow balcony-feature__kicker">
              <span className="eyebrow__mark" aria-hidden="true" />
              {config.kicker || "A Hitboss SA platform"}
            </p>
            <h2 className="display-lg balcony-feature__title" id="balcony-feature-title">
              {config.title || "Lekompo Balcony Mix"}
            </h2>
            {config.subtitle && <p className="serif-accent balcony-feature__subtitle">{config.subtitle}</p>}
            {config.intro && <p className="balcony-feature__intro">{config.intro}</p>}

            <div className="balcony-feature__actions">
              <Link to="/lekompo-balcony-mix" className="btn btn--light btn--lg">
                Enter the Balcony Mix
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              {isExternal(ctaUrl) ? (
                <a href={ctaUrl} target="_blank" rel="noopener noreferrer" className="btn btn--ghost btn--lg">
                  {ctaLabel}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              ) : (
                <Link to={ctaUrl} className="btn btn--ghost btn--lg">
                  {ctaLabel}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              )}
            </div>
          </Reveal>
        </div>

        {config.highlights.length > 0 && (
          <Reveal className="balcony-feature__panel" delay={0.15}>
            <p className="balcony-feature__panel-title">Why it matters</p>
            <ul className="balcony-feature__list">
              {config.highlights.map((item, index) => (
                <li key={item} className="balcony-feature__item">
                  <span className="balcony-feature__num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </div>

      {config.note && (
        <div className="container">
          <p className="balcony-feature__note">
            <Info size={15} aria-hidden="true" />
            <span>{config.note}</span>
          </p>
        </div>
      )}
    </section>
  );
}
