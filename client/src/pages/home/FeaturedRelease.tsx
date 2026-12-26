import { ArrowUpRight, Disc3 } from "lucide-react";
import { Link } from "react-router-dom";
import { AudioPreview } from "../../components/AudioPreview";
import { Reveal } from "../../components/Reveal";
import { SmartImage } from "../../components/SmartImage";
import { RELEASE_TYPE_LABELS } from "../../lib/constants";
import { formatDate, linkPlatformLabel, releaseArtistsLine } from "../../lib/format";
import type { MusicRelease } from "../../types";

interface FeaturedReleaseProps {
  release: MusicRelease | null;
}

/** Editorial spotlight for the latest featured release, with 30-second preview audio. */
export function FeaturedRelease({ release }: FeaturedReleaseProps) {
  if (!release) return null;

  const artistsLine = releaseArtistsLine(release);

  return (
    <section className="section featured-release" id="featured-release">
      <span className="featured-release__ghost" aria-hidden="true">
        Featured
      </span>
      <div className="container">
        <div className="featured-release__grid">
          <Reveal className="featured-release__art">
            <div className="featured-release__cover">
              <SmartImage
                src={release.coverArtwork}
                alt={`${release.title} cover artwork`}
                fallbackLabel={release.title}
                width={900}
                height={900}
                eager
              />
              <span className="featured-release__stamp">
                <Disc3 size={14} aria-hidden="true" /> Latest release
              </span>
            </div>
            <div className="featured-release__disc" aria-hidden="true">
              <span>NEW · {RELEASE_TYPE_LABELS[release.releaseType].toUpperCase()} · NEW · {RELEASE_TYPE_LABELS[release.releaseType].toUpperCase()} · </span>
            </div>
          </Reveal>

          <Reveal className="featured-release__body" delay={0.12}>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Featured release
            </p>
            <p className="featured-release__meta">
              {RELEASE_TYPE_LABELS[release.releaseType]} <span aria-hidden="true">·</span> {formatDate(release.releaseDate)}
            </p>
            <h2 className="display-md featured-release__title">{release.title}</h2>
            <p className="featured-release__artists">{artistsLine}</p>

            {release.description && <p className="featured-release__desc">{release.description}</p>}

            {release.previewAudioUrl && (
              <AudioPreview src={release.previewAudioUrl} label={`Play 30-second preview — ${release.title}`} className="featured-release__audio" />
            )}

            {release.streamingLinks.length > 0 && (
              <ul className="stream-chips" aria-label="Listen on">
                {release.streamingLinks.slice(0, 4).map((link) => (
                  <li key={`${link.platform}-${link.url}`}>
                    <a className="chip-link" href={link.url} target="_blank" rel="noopener noreferrer">
                      {link.label || linkPlatformLabel(link.platform)}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <div className="featured-release__cta">
              <Link to={`/music/${release.slug}`} className="btn btn--light">
                View the release
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/music" className="arrow-link">
                All music <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
