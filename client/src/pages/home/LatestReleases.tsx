import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/Feedback";
import { ReleaseCard } from "../../components/ReleaseCard";
import { Reveal } from "../../components/Reveal";
import type { MusicRelease } from "../../types";

interface LatestReleasesProps {
  releases: MusicRelease[];
  /** Release already spotlighted above — removed from the grid to avoid repetition. */
  excludeId?: string | null;
}

/** Asymmetric grid of the newest catalogue additions. */
export function LatestReleases({ releases, excludeId }: LatestReleasesProps) {
  const items = releases.filter((release) => release.id !== excludeId).slice(0, 5);

  return (
    <section className="section latest-releases" id="latest-releases">
      <div className="container">
        <header className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Latest releases
            </p>
            <h2 className="display-lg section-head__title">
              FRESH FROM <em className="serif-accent">the studio</em>
            </h2>
          </div>
          <Link to="/music" className="arrow-link section-head__link">
            View all music <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>

        {items.length ? (
          <div className="latest-grid">
            {items.map((release, index) => (
              <Reveal key={release.id} className="latest-grid__cell" delay={(index % 3) * 0.08}>
                <ReleaseCard release={release} meta="type" />
              </Reveal>
            ))}
            <Reveal className="latest-grid__cell latest-grid__cell--all" delay={0.1}>
              <Link to="/music" className="all-tile">
                <span className="all-tile__eyebrow">The full catalogue</span>
                <span className="all-tile__title">
                  Explore <em className="serif-accent">all releases</em>
                </span>
                <span className="all-tile__icon" aria-hidden="true">
                  <ArrowUpRight size={26} />
                </span>
              </Link>
            </Reveal>
          </div>
        ) : (
          <EmptyState
            title="Releases are on the way"
            message="New music will be published here as soon as it is ready."
          />
        )}
      </div>
    </section>
  );
}
