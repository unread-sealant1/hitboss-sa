import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal } from "../../components/Reveal";
import type { Collaborator } from "../../types";

interface CollaboratorsSectionProps {
  collaborators: Collaborator[];
}

function MarqueeRow({ items, reverse = false }: { items: Collaborator[]; reverse?: boolean }) {
  const loop = [...items, ...items];
  return (
    <div className={reverse ? "marquee marquee--reverse" : "marquee"}>
      <div className="marquee__track">
        {loop.map((person, index) => (
          <span className="marquee__item" key={`${person.id}-${index}`} aria-hidden={index >= items.length ? "true" : undefined}>
            <span className="marquee__name">{person.name}</span>
            {person.role && <span className="marquee__role">{person.role}</span>}
            <span className="marquee__mark" aria-hidden="true">
              ✦
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Dual scrolling marquees of featured collaborators (static wrap for reduced motion). */
export function CollaboratorsSection({ collaborators }: CollaboratorsSectionProps) {
  if (!collaborators.length) return null;

  const rowA = collaborators.filter((_, index) => index % 2 === 0);
  const rowB = collaborators.filter((_, index) => index % 2 === 1);

  return (
    <section className="section collaborators" id="collaborators">
      <div className="container">
        <header className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Collaborators
            </p>
            <h2 className="display-lg section-head__title">
              THE CULTURE, <em className="serif-accent">together</em>
            </h2>
          </div>
          <Link to="/productions" className="arrow-link section-head__link">
            See the credits <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>
        <Reveal>
          <p className="lead collaborators__lead">
            Artists, vocalists and producers credited alongside Hitboss SA across releases and productions.
          </p>
        </Reveal>
      </div>

      <Reveal className="collaborators__marquees" delay={0.1}>
        <MarqueeRow items={rowA} />
        {rowB.length > 0 && <MarqueeRow items={rowB} reverse />}
      </Reveal>
    </section>
  );
}
