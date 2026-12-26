import { ArrowLeft, ArrowUpRight, Music2 } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { AudioPreview } from "../components/AudioPreview";
import { ErrorState, PageLoader } from "../components/Feedback";
import { LiteYouTube } from "../components/LiteYouTube";
import { ReleaseCard } from "../components/ReleaseCard";
import { Reveal } from "../components/Reveal";
import { Seo, absoluteUrl, useSiteOrigin } from "../components/Seo";
import { SmartImage } from "../components/SmartImage";
import { SocialIcon } from "../components/SocialIcon";
import { useAsync } from "../hooks/useAsync";
import { parseYouTubeId } from "../lib/api";
import { RELEASE_TYPE_LABELS, VERIFICATION_LABELS } from "../lib/constants";
import { formatDate, linkPlatformLabel, releaseArtistsLine, truncate } from "../lib/format";
import { getMusicRelease, listMusic } from "../services/public";

/** Dedicated release page: artwork, preview, streaming links, tracklist, video and related releases. */
export function ReleaseDetailPage() {
  const { slug = "" } = useParams();
  const origin = useSiteOrigin();

  const { data: release, loading, error, reload } = useAsync((signal) => getMusicRelease(slug, signal), [slug]);
  const { data: more } = useAsync((signal) => listMusic({ limit: 6 }, signal), [slug]);

  const related = useMemo(
    () => (more?.items ?? []).filter((item) => item.id !== release?.id).slice(0, 3),
    [more, release]
  );

  const jsonLd = useMemo(() => {
    if (!release) return null;
    return {
      "@type": "MusicAlbum",
      name: release.title,
      albumProductionType: "https://schema.org/StudioAlbum",
      albumReleaseType:
        release.releaseType === "single"
          ? "https://schema.org/SingleRelease"
          : release.releaseType === "ep"
            ? "https://schema.org/EPRelease"
            : "https://schema.org/AlbumRelease",
      byArtist: release.artists.map((name) => ({ "@type": "MusicGroup", name })),
      datePublished: release.releaseDate,
      image: absoluteUrl(release.coverArtwork, origin),
      url: `${origin}/music/${release.slug}`,
      numTracks: release.tracks.length,
      track: release.tracks.map((track, index) => ({
        "@type": "MusicRecording",
        name: track.title,
        position: index + 1,
        ...(track.duration ? { duration: track.duration } : {}),
        ...(track.featuredArtists.length
          ? { byArtist: track.featuredArtists.map((name) => ({ "@type": "MusicGroup", name })) }
          : {}),
      })),
    };
  }, [release, origin]);

  if (loading && !release) return <PageLoader label="Loading release" />;

  if (error || !release) {
    return (
      <div className="page-fallback">
        <Seo title="Release unavailable" noIndex />
        <ErrorState
          title="This release could not be found"
          message={error || "It may have been moved or is not published yet."}
          onRetry={reload}
        />
        <Link to="/music" className="btn btn--ghost">
          <ArrowLeft size={16} aria-hidden="true" /> Back to the catalogue
        </Link>
      </div>
    );
  }

  const artistsLine = releaseArtistsLine(release);
  const videoId = release.musicVideoYouTubeId || parseYouTubeId(release.musicVideoUrl);
  const metaDescription = truncate(
    release.description ||
      `${release.title} by ${artistsLine} — ${RELEASE_TYPE_LABELS[release.releaseType]} released ${formatDate(release.releaseDate)}. Listen on streaming platforms or preview a clip.`,
    160
  );

  return (
    <>
      <Seo
        title={release.title}
        description={metaDescription}
        image={release.coverArtwork}
        type="music.album"
        path={`/music/${release.slug}`}
        jsonLd={jsonLd}
      />

      <article className="release-detail">
        <header className="release-hero">
          <div className="release-hero__bg" aria-hidden="true">
            <img src={absoluteUrl(release.coverArtwork, "") || "/assets/images/hero-atmosphere.jpg"} alt="" loading="eager" decoding="async" />
          </div>
          <div className="release-hero__veil" aria-hidden="true" />

          <div className="container release-hero__inner">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/music">Music</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{release.title}</span>
            </nav>

            <div className="release-hero__grid">
              <Reveal className="release-hero__art">
                <SmartImage
                  src={release.coverArtwork}
                  alt={`${release.title} cover artwork`}
                  fallbackLabel={release.title}
                  width={900}
                  height={900}
                  eager
                />
              </Reveal>

              <Reveal className="release-hero__info" delay={0.1}>
                <div className="release-hero__tags">
                  <span className="badge badge--crimson">{RELEASE_TYPE_LABELS[release.releaseType]}</span>
                  <span className="badge">{formatDate(release.releaseDate)}</span>
                  {release.featured && <span className="badge">Featured</span>}
                </div>

                <h1 className="display-lg release-hero__title">{release.title}</h1>
                {artistsLine && <p className="release-hero__artists">{artistsLine}</p>}
                {release.description && <p className="release-hero__desc">{release.description}</p>}

                {release.previewAudioUrl && (
                  <AudioPreview src={release.previewAudioUrl} label="Play 30-second preview" className="release-hero__audio" />
                )}

                {release.streamingLinks.length > 0 && (
                  <div className="release-hero__listen">
                    <p className="field__label">Listen on</p>
                    <ul className="listen-links">
                      {release.streamingLinks.map((link) => (
                        <li key={`${link.platform}-${link.url}`}>
                          <a className="btn btn--ghost btn--sm" href={link.url} target="_blank" rel="noopener noreferrer">
                            <SocialIcon platform={link.platform} size={15} />
                            {link.label || linkPlatformLabel(link.platform)}
                            <ArrowUpRight size={14} aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {release.tags.length > 0 && (
                  <ul className="tag-list" aria-label="Tags">
                    {release.tags.map((tag) => (
                      <li key={tag}>
                        <Link to={`/music?q=${encodeURIComponent(tag)}`} className="tag">
                          #{tag}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Reveal>
            </div>
          </div>
        </header>

        <div className="section release-body">
          <div className="container">
            {(release.tracks.length > 0 || videoId) && (
              <div className="release-body__cols">
                {release.tracks.length > 0 && (
                  <section className="tracklist" aria-labelledby="tracklist-title">
                    <p className="eyebrow">
                      <span className="eyebrow__mark" aria-hidden="true" />
                      Tracklist
                    </p>
                    <h2 className="display-sm tracklist__heading" id="tracklist-title">
                      {release.tracks.length} {release.tracks.length === 1 ? "track" : "tracks"}
                    </h2>
                    <ol className="tracklist__list">
                      {release.tracks.map((track, index) => (
                        <li key={`${track.title}-${index}`} className="tracklist__row">
                          <span className="tracklist__num" aria-hidden="true">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="tracklist__info">
                            <span className="tracklist__title">{track.title}</span>
                            {track.featuredArtists.length > 0 && (
                              <span className="tracklist__feat">feat. {track.featuredArtists.join(", ")}</span>
                            )}
                          </span>
                          {track.duration && <span className="tracklist__dur">{track.duration}</span>}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                {videoId && (
                  <section className="release-video" aria-labelledby="release-video-title">
                    <p className="eyebrow">
                      <span className="eyebrow__mark" aria-hidden="true" />
                      Music video
                    </p>
                    <h2 className="display-sm tracklist__heading" id="release-video-title">
                      Watch <em className="serif-accent">the visual</em>
                    </h2>
                    <LiteYouTube videoId={videoId} title={`${release.title} — music video`} poster={release.coverArtwork} />
                  </section>
                )}
              </div>
            )}

            <div className="release-provenance">
              <Music2 size={16} aria-hidden="true" />
              <p>
                {release.verificationNote ||
                  "Release metadata and artwork are sourced from the official streaming catalogue."}{" "}
                {release.sourceUrl && (
                  <a href={release.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                    View source <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}
              </p>
              <span className="badge">{VERIFICATION_LABELS[release.verificationStatus]}</span>
            </div>

            <div className="release-body__back">
              <Link to="/music" className="btn btn--ghost btn--sm">
                <ArrowLeft size={15} aria-hidden="true" /> Back to the catalogue
              </Link>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="section section--charcoal release-more">
          <div className="container">
            <header className="section-head">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow__mark" aria-hidden="true" />
                  Keep listening
                </p>
                <h2 className="display-md section-head__title">
                  MORE <em className="serif-accent">releases</em>
                </h2>
              </div>
              <Link to="/music" className="arrow-link section-head__link">
                All music <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </header>
            <div className="catalogue__grid">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={index * 0.07}>
                  <ReleaseCard release={item} meta="type" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
