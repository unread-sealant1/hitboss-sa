import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { scrollToId } from "../../lib/format";
import type { SiteConfig } from "../../types";

interface HeroProps {
  site: SiteConfig;
}

const LINES = [
  { text: "THE SOUND.", accent: false },
  { text: "THE CULTURE.", accent: false },
  { text: "THE MOVEMENT.", accent: true },
];

/** Full-viewport cinematic opener: hero artwork, oversized statement, dual CTAs, scroll cue. */
export function Hero({ site }: HeroProps) {
  const reduce = useReducedMotion();

  return (
    <section className="hero" aria-label="Hitboss SA — The Sound. The Culture. The Movement.">
      <div className="hero__bg" aria-hidden="true">
        <img src="/assets/images/artist-hero.jpg" alt="" loading="eager" decoding="async" draggable={false} />
      </div>
      <div className="hero__veil" aria-hidden="true" />
      <div className="hero__glow" aria-hidden="true" />

      <div className="hero__rail hero__rail--left" aria-hidden="true">
        <span>Hitboss SA — Official</span>
      </div>
      <div className="hero__rail hero__rail--right" aria-hidden="true">
        <span>{site.location || "Polokwane · Limpopo · South Africa"}</span>
      </div>

      <div className="container container--wide hero__inner">
        <motion.div
          className="hero__top"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="eyebrow">
            <span className="eyebrow__mark" aria-hidden="true" />
            {site.brandName || "Hitboss SA"} — {site.artistName || "Clarence Mangena"}
          </p>
          <span className="hero__top-tag">Lekompo · Polokwane · Since 2007</span>
        </motion.div>

        <h1 className="hero__title display-xl">
          {LINES.map((line, index) => {
            const [lead, ...rest] = line.accent ? ["THE ", "MOVEMENT."] : [line.text];
            return (
              <span className={index === 2 ? "hero__line hero__line--accent" : "hero__line"} key={line.text}>
                <motion.span
                  className="hero__line-inner"
                  initial={reduce ? false : { y: "112%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 1.05, delay: 0.2 + index * 0.11, ease: [0.16, 1, 0.3, 1] }}
                >
                  {line.accent ? (
                    <>
                      {lead}
                      <em className="serif-accent hero__accent">{rest.join(" ")}</em>
                    </>
                  ) : (
                    line.text
                  )}
                </motion.span>
              </span>
            );
          })}
        </h1>

        <motion.div
          className="hero__foot"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="hero__sub">{site.subTagline}</p>
          <div className="hero__actions">
            <Link to="/music" className="btn btn--primary btn--lg">
              Explore the music
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/book" className="btn btn--ghost btn--lg">
              Book Hitboss
            </Link>
          </div>
        </motion.div>
      </div>

      <button type="button" className="hero__scroll" onClick={() => scrollToId("featured-release")} aria-label="Scroll to featured release">
        <span className="hero__scroll-track" aria-hidden="true">
          <span className="hero__scroll-line" />
        </span>
        <span className="hero__scroll-label">Scroll</span>
        <ArrowDown size={14} aria-hidden="true" />
      </button>
    </section>
  );
}
