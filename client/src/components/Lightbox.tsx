import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ExternalLink, X } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { useLockBodyScroll } from "../hooks/useLockBodyScroll";
import { assetUrl, parseYouTubeId } from "../lib/api";
import { MEDIA_CATEGORY_LABELS } from "../lib/constants";
import { formatDateShort } from "../lib/format";
import type { MediaItem } from "../types";

interface LightboxProps {
  items: MediaItem[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

/**
 * Accessible media viewer: keyboard navigation (Esc / ← / →), focus trap,
 * body-scroll lock, image + video playback (YouTube iframe or native video).
 */
export function Lightbox({ items, index, onClose, onNavigate }: LightboxProps) {
  const open = index !== null && Boolean(items[index]);
  const dialogRef = useRef<HTMLDivElement>(null);
  useLockBodyScroll(open);

  const goPrev = useCallback(() => {
    if (index === null || !items.length) return;
    onNavigate((index - 1 + items.length) % items.length);
  }, [index, items.length, onNavigate]);

  const goNext = useCallback(() => {
    if (index === null || !items.length) return;
    onNavigate((index + 1) % items.length);
  }, [index, items.length, onNavigate]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "Tab") {
        const root = dialogRef.current;
        if (!root) return;
        const focusable = Array.from(
          root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], iframe, video, [tabindex]:not([tabindex="-1"])')
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [open, goNext, goPrev, onClose]);

  const item = index !== null ? items[index] : null;
  const youtubeId = item ? item.youtubeId || parseYouTubeId(item.videoUrl) : "";
  const imageSrc = item ? assetUrl(item.image) : "";

  return (
    <AnimatePresence>
      {open && item && index !== null && (
        <motion.div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Media viewer: ${item.title}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            className="lightbox__dialog"
            key={item.id}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <button type="button" className="lightbox__close" onClick={onClose} aria-label="Close viewer">
              <X size={22} aria-hidden="true" />
            </button>

            {items.length > 1 && (
              <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={goPrev} aria-label="Previous item">
                <ArrowLeft size={22} aria-hidden="true" />
              </button>
            )}
            {items.length > 1 && (
              <button type="button" className="lightbox__nav lightbox__nav--next" onClick={goNext} aria-label="Next item">
                <ArrowRight size={22} aria-hidden="true" />
              </button>
            )}

            <div className="lightbox__stage">
              {item.type === "video" && youtubeId ? (
                <div className="lightbox__embed">
                  <iframe
                    key={youtubeId}
                    src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                    title={item.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              ) : item.type === "video" && item.videoUrl ? (
                <video
                  key={item.id}
                  className="lightbox__video"
                  controls
                  autoPlay
                  playsInline
                  poster={imageSrc || undefined}
                  src={assetUrl(item.videoUrl)}
                />
              ) : imageSrc ? (
                <img className="lightbox__image" src={imageSrc} alt={item.title} />
              ) : (
                <div className="lightbox__missing">No preview is available for this item.</div>
              )}
            </div>

            <div className="lightbox__caption">
              <div className="lightbox__caption-main">
                <p className="lightbox__eyebrow">
                  {MEDIA_CATEGORY_LABELS[item.category]}
                  {item.series ? ` · ${item.series}` : ""}
                  {item.date ? ` · ${formatDateShort(item.date)}` : ""}
                </p>
                <h3 className="lightbox__title">{item.title}</h3>
                {item.caption && <p className="lightbox__text">{item.caption}</p>}
                {item.credit && <p className="lightbox__credit">{item.credit}</p>}
              </div>
              <div className="lightbox__side">
                <span className="lightbox__counter">
                  {index + 1} / {items.length}
                </span>
                {item.sourceUrl && (
                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                    Source <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
