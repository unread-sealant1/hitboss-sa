import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { assetUrl } from "../lib/api";
import { cx } from "../lib/format";

interface LiteYouTubeProps {
  videoId: string;
  title: string;
  /** Optional stored thumbnail path (e.g. /assets/thumbs/<id>.jpg). */
  poster?: string;
  className?: string;
  autoPlay?: boolean;
}

/**
 * Privacy-friendly "lite" YouTube embed: only loads the YouTube iframe after
 * the visitor presses play. Thumbnails fall back from the local file to
 * YouTube's image CDN if the local thumbnail is missing.
 */
export function LiteYouTube({ videoId, title, poster, className, autoPlay = false }: LiteYouTubeProps) {
  const [playing, setPlaying] = useState(autoPlay);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    setPlaying(autoPlay);
  }, [autoPlay, videoId]);

  useEffect(() => {
    setStage(0);
  }, [videoId, poster]);

  const candidates = Array.from(
    new Set(
      [
        poster ? assetUrl(poster) : null,
        `/assets/thumbs/${videoId}.jpg`,
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      ].filter(Boolean) as string[]
    )
  );
  const posterSrc = stage < candidates.length ? candidates[stage] : "";

  if (playing) {
    return (
      <div className={cx("lite-youtube lite-youtube--playing", className)}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <div className={cx("lite-youtube", className)}>
      <button
        type="button"
        className="lite-youtube__poster"
        onClick={() => setPlaying(true)}
        aria-label={`Play video: ${title}`}
      >
        {posterSrc ? (
          <img
            src={posterSrc}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setStage((value) => value + 1)}
          />
        ) : (
          <span className="lite-youtube__blank" aria-hidden="true" />
        )}
        <span className="lite-youtube__shade" aria-hidden="true" />
        <span className="lite-youtube__play" aria-hidden="true">
          <Play size={26} fill="currentColor" />
        </span>
        <span className="lite-youtube__hint" aria-hidden="true">
          Play on YouTube
        </span>
      </button>
    </div>
  );
}
