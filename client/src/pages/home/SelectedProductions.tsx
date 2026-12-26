import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/Feedback";
import { Reveal } from "../../components/Reveal";
import { SmartImage } from "../../components/SmartImage";
import { cx, formatYear, joinNames } from "../../lib/format";
import type { Production } from "../../types";

interface SelectedProductionsProps {
  productions: Production[];
}

/** Numbered production-credit list with a live artwork preview panel. */
export function SelectedProductions({ productions }: SelectedProductionsProps) {
  const [active, setActive] = useState(0);
  const safeIndex = Math.min(active, Math.max(0, productions.length - 1));
  const current = productions[safeIndex];

  return (
    <section className="section section--charcoal productions-showcase" id="productions">
      <div className="container">
        <header className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Selected productions
            </p>
            <h2 className="display-lg section-head__title">
              BEHIND <em className="serif-accent">the records</em>
            </h2>
          </div>
          <Link to="/productions" className="arrow-link section-head__link">
            All productions <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>

        {!productions.length || !current ? (
          <EmptyState
            title="Production credits coming soon"
            message="Studio credits will be published here as they are confirmed."
          />
        ) : (
          <div className="productions-showcase__grid">
            <div className="productions-showcase__list-col">
              <ol className="prod-list">
                {productions.map((production, index) => (
                  <li key={production.id}>
                    <button
                      type="button"
                      className={cx("prod-row", index === safeIndex && "is-active")}
                      onMouseEnter={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      onClick={() => setActive(index)}
                      aria-pressed={index === safeIndex}
                    >
                      <span className="prod-row__num">{String(index + 1).padStart(2, "0")}</span>
                      <span className="prod-row__title">{production.title}</span>
                      <span className="prod-row__meta">
                        <span className="prod-row__role">{production.role || "Production"}</span>
                        <span className="prod-row__artists">
                          {production.creditedArtists.length ? joinNames(production.creditedArtists, 3) : "Hitboss SA"}
                        </span>
                      </span>
                      <span className="prod-row__year">{formatYear(production.releaseDate, "")}</span>
                      <ArrowUpRight className="prod-row__arrow" size={20} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <Reveal className="productions-showcase__preview" delay={0.1}>
              <div className="prod-preview" aria-live="polite">
                <div className="prod-preview__art">
                  <SmartImage
                    key={current.id}
                    src={current.artwork}
                    alt={`${current.title} — production artwork`}
                    fallbackLabel={current.title}
                    width={720}
                    height={720}
                  />
                  <span className="prod-preview__index" aria-hidden="true">
                    {String(safeIndex + 1).padStart(2, "0")} / {String(productions.length).padStart(2, "0")}
                  </span>
                </div>
                <div className="prod-preview__body">
                  <p className="prod-preview__role">{current.role || "Production"}</p>
                  <h3 className="prod-preview__title">{current.title}</h3>
                  {current.creditedArtists.length > 0 && (
                    <p className="prod-preview__credit">
                      <span>Credited artists</span> {current.creditedArtists.join(", ")}
                    </p>
                  )}
                  {current.description && <p className="prod-preview__desc">{current.description}</p>}
                  <Link to="/productions" className="text-link">
                    Full production portfolio <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        )}
      </div>
    </section>
  );
}
