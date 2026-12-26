import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal } from "../../components/Reveal";
import { PRESS_CATEGORY_LABELS } from "../../lib/constants";
import { cx, formatDate } from "../../lib/format";
import type { PressPublication } from "../../types";

interface PressSectionProps {
  press: PressPublication[];
}

/** Press coverage presented as an editorial clipping wall. */
export function PressSection({ press }: PressSectionProps) {
  if (!press.length) return null;

  return (
    <section className="section section--charcoal press-section" id="press">
      <div className="container">
        <header className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              In the press
            </p>
            <h2 className="display-lg section-head__title">
              THE STORY <em className="serif-accent">so far</em>
            </h2>
          </div>
          <Link to="/about#sources" className="arrow-link section-head__link">
            Sources &amp; verification <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>
        <Reveal>
          <p className="lead press-section__lead">
            Features, interviews and news coverage of Hitboss SA and the Lekompo movement — every article links to its
            original publisher.
          </p>
        </Reveal>

        <div className="press-grid">
          {press.map((item, index) => (
            <Reveal key={item.id} delay={index * 0.06} className={cx("press-grid__cell", index === 0 && "press-grid__cell--lead")}>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="press-card">
                <div className="press-card__meta">
                  <span className="press-card__pub">{item.publication}</span>
                  <span aria-hidden="true">·</span>
                  <span>{PRESS_CATEGORY_LABELS[item.category]}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={item.date}>{formatDate(item.date)}</time>
                </div>
                <h3 className="press-card__title">{item.title}</h3>
                {item.excerpt && <p className="press-card__excerpt">{item.excerpt}</p>}
                <div className="press-card__foot">
                  {item.author ? <span className="press-card__author">By {item.author}</span> : <span />}
                  <span className="press-card__cta">
                    Read article <ArrowUpRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
