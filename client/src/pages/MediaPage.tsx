import { Play } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "../components/Feedback";
import { Lightbox } from "../components/Lightbox";
import { PageHeader } from "../components/PageHeader";
import { Seo, useSiteOrigin } from "../components/Seo";
import { SmartImage } from "../components/SmartImage";
import { useAsync } from "../hooks/useAsync";
import { parseYouTubeId } from "../lib/api";
import { MEDIA_CATEGORY_LABELS, MEDIA_CATEGORY_OPTIONS } from "../lib/constants";
import { cx } from "../lib/format";
import { listMedia } from "../services/public";
import type { MediaCategory, MediaItem, MediaType } from "../types";

function thumbnailFor(item: MediaItem): string {
  if (item.image) return item.image;
  const id = item.youtubeId || parseYouTubeId(item.videoUrl);
  return id ? `/assets/thumbs/${id}.jpg` : "";
}

/** Media gallery: filterable masonry wall with a keyboard-accessible lightbox for images and video. */
export function MediaPage() {
  const origin = useSiteOrigin();
  const { data, loading, error, reload } = useAsync((signal) => listMedia({ limit: 60 }, signal), []);
  const items = useMemo(() => data?.items ?? [], [data]);

  const [typeFilter, setTypeFilter] = useState<"all" | MediaType>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | MediaCategory>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const typeCounts = useMemo(
    () => ({
      all: items.length,
      image: items.filter((item) => item.type === "image").length,
      video: items.filter((item) => item.type === "video").length,
    }),
    [items]
  );

  const categoriesPresent = useMemo(() => {
    const present = new Set(
      items.filter((item) => typeFilter === "all" || item.type === typeFilter).map((item) => item.category)
    );
    return MEDIA_CATEGORY_OPTIONS.filter((option) => present.has(option.value));
  }, [items, typeFilter]);

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          (typeFilter === "all" || item.type === typeFilter) &&
          (categoryFilter === "all" || item.category === categoryFilter)
      ),
    [items, typeFilter, categoryFilter]
  );

  const changeType = (next: "all" | MediaType) => {
    setTypeFilter(next);
    setLightboxIndex(null);
    if (categoryFilter !== "all") {
      const present = new Set(
        items.filter((item) => next === "all" || item.type === next).map((item) => item.category)
      );
      if (!present.has(categoryFilter)) setCategoryFilter("all");
    }
  };

  const changeCategory = (next: "all" | MediaCategory) => {
    setCategoryFilter(next);
    setLightboxIndex(null);
  };

  const jsonLd = {
    "@type": "CollectionPage",
    name: "Media — Hitboss SA",
    description: "Visualisers, artwork, studio sessions and behind-the-scenes media from Hitboss SA.",
    url: `${origin}/media`,
  };

  const total = items.length;

  return (
    <>
      <Seo
        title="Media"
        description="The Hitboss SA media gallery — music video visualisers, original release artwork, studio imagery and behind-the-scenes moments."
        image="/assets/images/culture-texture.jpg"
        path="/media"
        jsonLd={jsonLd}
      />

      <PageHeader
        eyebrow="Media"
        title={
          <>
            THE <em className="serif-accent">gallery</em>
          </>
        }
        lead="Visualisers, original artwork and behind-the-scenes moments — tap any tile to open the viewer."
        image="/assets/images/culture-texture.jpg"
        aside={<span className="page-head__meta">{total} items</span>}
      />

      <section className="section media-page">
        <div className="container container--wide">
          <div className="media-toolbar">
            <div className="chips chips--scroll" role="group" aria-label="Filter by media type">
              {(
                [
                  { value: "all", label: "All media" },
                  { value: "image", label: "Images" },
                  { value: "video", label: "Videos" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={cx("chip", typeFilter === option.value && "is-active")}
                  aria-pressed={typeFilter === option.value}
                  onClick={() => changeType(option.value)}
                >
                  {option.label} <span className="chip__count">{typeCounts[option.value]}</span>
                </button>
              ))}
            </div>

            {categoriesPresent.length > 0 && (
              <div className="chips chips--scroll chips--subtle" role="group" aria-label="Filter by category">
                <button
                  type="button"
                  className={cx("chip chip--sm", categoryFilter === "all" && "is-active")}
                  aria-pressed={categoryFilter === "all"}
                  onClick={() => changeCategory("all")}
                >
                  All categories
                </button>
                {categoriesPresent.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cx("chip chip--sm", categoryFilter === option.value && "is-active")}
                    aria-pressed={categoryFilter === option.value}
                    onClick={() => changeCategory(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && !data ? (
            <ErrorState title="The gallery could not load" message={error} onRetry={reload} />
          ) : loading && !data ? (
            <div className="masonry" aria-hidden="true">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} className={cx("skeleton-card__art", n % 3 === 0 ? "skeleton--tall" : n % 2 === 0 ? "skeleton--wide" : "")} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState title="Nothing in this filter yet" message="Try another media type or category.">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setTypeFilter("all");
                  setCategoryFilter("all");
                }}
              >
                Show all media
              </button>
            </EmptyState>
          ) : (
            <div className="masonry">
              {filtered.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className="media-tile"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`${item.type === "video" ? "Play video" : "View image"}: ${item.title}`}
                >
                  <span className="media-tile__frame">
                    <SmartImage
                      src={thumbnailFor(item)}
                      alt={item.title}
                      fallbackLabel={item.title}
                      width={800}
                      height={index % 3 === 0 ? 1000 : 600}
                    />
                    <span className="media-tile__shade" aria-hidden="true" />
                    {item.type === "video" && (
                      <span className="media-tile__play" aria-hidden="true">
                        <Play size={22} fill="currentColor" />
                      </span>
                    )}
                    <span className="media-tile__badge">{MEDIA_CATEGORY_LABELS[item.category]}</span>
                    <span className="media-tile__caption">
                      <span className="media-tile__title">{item.title}</span>
                      <span className="media-tile__meta">
                        {item.type === "video" ? "Video" : "Image"}
                        {item.series ? ` · ${item.series}` : ""}
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <Lightbox items={filtered} index={lightboxIndex} onClose={() => setLightboxIndex(null)} onNavigate={setLightboxIndex} />
    </>
  );
}
