import { ArrowUpRight } from "lucide-react";
import { Reveal } from "../../components/Reveal";
import { SocialIcon } from "../../components/SocialIcon";
import type { SocialLink } from "../../types";

interface SocialSectionProps {
  socials: SocialLink[];
}

/** Official channels grid. */
export function SocialSection({ socials }: SocialSectionProps) {
  if (!socials.length) return null;

  return (
    <section className="section social-section" id="follow">
      <div className="container">
        <header className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Official channels
            </p>
            <h2 className="display-lg section-head__title">
              FOLLOW <em className="serif-accent">the movement</em>
            </h2>
          </div>
        </header>
        <Reveal>
          <p className="lead social-section__lead">
            New releases, Balcony Mix announcements and behind-the-scenes — straight from the official accounts.
          </p>
        </Reveal>

        <ul className="social-grid">
          {socials.map((social, index) => (
            <li key={social.id}>
              <Reveal delay={index * 0.05}>
                <a className="social-card" href={social.url} target="_blank" rel="noopener noreferrer">
                  <span className="social-card__icon">
                    <SocialIcon platform={social.platform} size={22} />
                  </span>
                  <span className="social-card__text">
                    <span className="social-card__name">{social.label}</span>
                    {social.handle && <span className="social-card__handle">{social.handle}</span>}
                  </span>
                  <ArrowUpRight className="social-card__arrow" size={22} aria-hidden="true" />
                </a>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
