import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { RELEASE_TYPE_LABELS } from "../lib/constants";
import { formatDateShort, formatYear, releaseArtistsLine } from "../lib/format";
import type { MusicRelease } from "../types";
import { SmartImage } from "./SmartImage";

interface ReleaseCardProps {
  release: MusicRelease;
  /** Meta line under the title: release type + date, year only, or nothing. */
  meta?: "type" | "year" | "none";
  eager?: boolean;
}

export function ReleaseCard({ release, meta = "type", eager = false }: ReleaseCardProps) {
  const metaLine =
    meta === "type"
      ? `${RELEASE_TYPE_LABELS[release.releaseType]} · ${formatDateShort(release.releaseDate)}`
      : meta === "year"
        ? formatYear(release.releaseDate)
        : "";
  const artists = releaseArtistsLine(release);

  return (
    <article className="release-card">
      <Link to={`/music/${release.slug}`} className="release-card__link" aria-label={`${release.title} — view release`}>
        <div className="release-card__art">
          <SmartImage
            src={release.coverArtwork}
            alt={`${release.title} cover artwork`}
            fallbackLabel={release.title}
            width={600}
            height={600}
            eager={eager}
          />
          <span className="release-card__overlay" aria-hidden="true">
            <span className="release-card__overlay-text">View release</span>
            <ArrowUpRight size={20} />
          </span>
          {release.featured && <span className="release-card__flag">Featured</span>}
        </div>
        <div className="release-card__body">
          <h3 className="release-card__title">{release.title}</h3>
          {artists && <p className="release-card__artists">{artists}</p>}
          {metaLine && <p className="release-card__meta">{metaLine}</p>}
        </div>
      </Link>
    </article>
  );
}
