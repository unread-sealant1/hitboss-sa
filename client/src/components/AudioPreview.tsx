import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cx } from "../lib/format";

interface AudioPreviewProps {
  src: string;
  label?: string;
  className?: string;
}

/**
 * Compact 30-second preview player used on the featured release and release
 * detail pages. Streams the official Apple Music preview clip when available.
 */
export function AudioPreview({ src, label = "30-second preview", className }: AudioPreviewProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setError(false);
  }, [src]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      return;
    }
    try {
      if (error) {
        setError(false);
        audio.load();
      }
      await audio.play();
    } catch {
      setError(true);
      setPlaying(false);
    }
  };

  return (
    <div className={cx("audio-preview", playing && "is-playing", error && "has-error", className)}>
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onTimeUpdate={(event) => {
          const audio = event.currentTarget;
          if (audio.duration && Number.isFinite(audio.duration)) {
            setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
          }
        }}
        onError={() => {
          setError(true);
          setPlaying(false);
        }}
      />
      <button
        type="button"
        className="audio-preview__btn"
        onClick={toggle}
        aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        aria-pressed={playing}
      >
        {playing ? <Pause size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
      </button>
      <div className="audio-preview__meta">
        <span className="audio-preview__label">{error ? "Preview unavailable right now — try again" : label}</span>
        <span className="audio-preview__track" aria-hidden="true">
          <span className="audio-preview__fill" style={{ width: `${progress}%` }} />
        </span>
      </div>
      <div className="audio-preview__bars" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
