import { ArrowUpRight, Play } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/Feedback";
import { LiteYouTube } from "../../components/LiteYouTube";
import { Reveal } from "../../components/Reveal";
import { parseYouTubeId } from "../../lib/api";
import { MEDIA_CATEGORY_LABELS } from "../../lib/constants";
import { cx, formatDateShort } from "../../lib/format";
import type { MediaItem } from "../../types";

interface VideoShowcaseProps {
  videos: MediaItem[];
}

/** Music-video stage: large privacy-friendly player plus a switchable playlist. */
export function VideoShowcase({ videos }: VideoShowcaseProps) {
  const [active, setActive] = useState(0);
  const playable = videos.filter((video) => video.youtubeId || parseYouTubeId(video.videoUrl));

  if (!playable.length) {
    return (
      <section className="section video-showcase" id="videos">
        <div className="container">
          <header className="section-head">
            <div>
              <p className="eyebrow">
                <span className="eyebrow__mark" aria-hidden="true" />
                Visuals
              </p>
              <h2 className="display-lg section-head__title">
                MUSIC VIDEOS <em className="serif-accent">&amp; visualisers</em>
              </h2>
            </div>
          </header>
          <EmptyState title="Visuals coming soon" message="Music videos and visualisers will be added here." />
        </div>
      </section>
    );
  }

  const current = playable[Math.min(active, playable.length - 1)];
  const currentId = current.youtubeId || parseYouTubeId(current.videoUrl);

  return (
    <section className="section video-showcase" id="videos">
      <div className="container">
        <header className="section-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__mark" aria-hidden="true" />
              Visuals
            </p>
            <h2 className="display-lg section-head__title">
              MUSIC VIDEOS <em className="serif-accent">&amp; visualisers</em>
            </h2>
          </div>
          <Link to="/media" className="arrow-link section-head__link">
            Open media gallery <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </header>

        <div className="video-showcase__grid">
          <Reveal className="video-showcase__stage">
            <LiteYouTube
              key={current.id}
              videoId={currentId}
              title={current.title}
              poster={current.image}
              className="video-showcase__player"
            />
            <div className="video-showcase__caption">
              <div>
                <p className="video-showcase__eyebrow">
                  {MEDIA_CATEGORY_LABELS[current.category]}
                  {current.date ? ` · ${formatDateShort(current.date)}` : ""}
                </p>
                <h3 className="video-showcase__title">{current.title}</h3>
              </div>
              <span className="video-showcase__counter" aria-hidden="true">
                {String(active + 1).padStart(2, "0")} / {String(playable.length).padStart(2, "0")}
              </span>
            </div>
          </Reveal>

          <Reveal className="video-showcase__playlist" delay={0.12}>
            <p className="video-showcase__playlist-label">Up next</p>
            <ul className="video-playlist">
              {playable.map((video, index) => {
                const thumb = video.image || `/assets/thumbs/${video.youtubeId || parseYouTubeId(video.videoUrl)}.jpg`;
                return (
                  <li key={video.id}>
                    <button
                      type="button"
                      className={cx("video-playlist__item", index === active && "is-active")}
                      onClick={() => setActive(index)}
                      aria-pressed={index === active}
                      aria-label={`Play ${video.title}`}
                    >
                      <span className="video-playlist__thumb">
                        <img src={thumb} alt="" loading="lazy" decoding="async" draggable={false} />
                        <span className="video-playlist__play" aria-hidden="true">
                          <Play size={14} fill="currentColor" />
                        </span>
                      </span>
                      <span className="video-playlist__text">
                        <span className="video-playlist__title">{video.title}</span>
                        <span className="video-playlist__meta">
                          {video.date ? formatDateShort(video.date) : MEDIA_CATEGORY_LABELS[video.category]}
                        </span>
                      </span>
                      <span className="video-playlist__index" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
