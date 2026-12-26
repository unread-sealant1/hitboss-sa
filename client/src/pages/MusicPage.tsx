import { RefreshCw, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { EmptyState, ErrorState, Skeleton } from "../components/Feedback";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { ReleaseCard } from "../components/ReleaseCard";
import { Reveal } from "../components/Reveal";
import { Seo, useSiteOrigin } from "../components/Seo";
import { useAsync } from "../hooks/useAsync";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { RELEASE_TYPE_OPTIONS } from "../lib/constants";
import { cx } from "../lib/format";
import { listMusic } from "../services/public";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
];

const TYPE_FILTERS = [{ value: "", label: "All releases" }, ...RELEASE_TYPE_OPTIONS];

const PAGE_SIZE = 12;

function CatalogueSkeleton() {
  return (
    <div className="catalogue__grid" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div className="skeleton-card" key={index}>
          <Skeleton className="skeleton-card__art" />
          <Skeleton className="skeleton-card__line skeleton-card__line--wide" />
          <Skeleton className="skeleton-card__line" />
        </div>
      ))}
    </div>
  );
}

/** Music catalogue with type filters, debounced search, sorting, pagination and URL-synced state. */
export function MusicPage() {
  const origin = useSiteOrigin();
  const [searchParams, setSearchParams] = useSearchParams();
  const [type, setType] = useState(() => searchParams.get("type") ?? "");
  const [sort, setSort] = useState(() => searchParams.get("sort") ?? "newest");
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get("page") ?? "1") || 1));
  const [searchInput, setSearchInput] = useState(() => searchParams.get("q") ?? "");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);
  const initialSearch = useRef(true);

  // Reset to the first page whenever the debounced search term changes.
  useEffect(() => {
    if (initialSearch.current) {
      initialSearch.current = false;
      return;
    }
    setPage(1);
  }, [debouncedSearch]);

  // Mirror the current view into the URL so filters can be shared or restored.
  useEffect(() => {
    const next = new URLSearchParams();
    if (type) next.set("type", type);
    if (debouncedSearch) next.set("q", debouncedSearch);
    if (sort && sort !== "newest") next.set("sort", sort);
    if (page > 1) next.set("page", String(page));
    setSearchParams(next, { replace: true });
  }, [type, debouncedSearch, sort, page, setSearchParams]);

  const { data, loading, error, reload } = useAsync(
    (signal) =>
      listMusic(
        { type: type || undefined, q: debouncedSearch || undefined, sort, page, limit: PAGE_SIZE },
        signal
      ),
    [type, debouncedSearch, sort, page]
  );

  const total = data?.meta.total ?? 0;
  const items = data?.items ?? [];
  const hasFilters = Boolean(type || debouncedSearch || sort !== "newest");

  const changeType = (value: string) => {
    setType(value);
    setPage(1);
  };

  const changeSort = (value: string) => {
    setSort(value);
    setPage(1);
  };

  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("catalogue-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearFilters = () => {
    setType("");
    setSort("newest");
    setSearchInput("");
    setPage(1);
  };

  const jsonLd = {
    "@type": "CollectionPage",
    name: "Music — Hitboss SA",
    description: "The full Hitboss SA catalogue: singles, EPs, mixtapes and DJ mixes.",
    url: `${origin}/music`,
  };

  return (
    <>
      <Seo
        title="Music"
        description="Explore the Hitboss SA music catalogue — Lekompo singles, EPs, mixtapes and Balcony Mix releases with streaming links and preview clips."
        image="/assets/images/studio-session.jpg"
        path="/music"
        jsonLd={jsonLd}
      />

      <PageHeader
        eyebrow="Music"
        title={
          <>
            THE <em className="serif-accent">catalogue</em>
          </>
        }
        lead="Singles, EPs, mixtapes and Balcony Mix releases — preview a clip here, then stream the full record on your favourite platform."
        image="/assets/images/studio-session.jpg"
        aside={
          <span className="page-head__meta">
            {total} {total === 1 ? "release" : "releases"}
          </span>
        }
      />

      <section className="section catalogue" id="catalogue">
        <div className="container">
          <div className="catalogue__toolbar">
            <div className="chips chips--scroll" role="group" aria-label="Filter by release type">
              {TYPE_FILTERS.map((option) => (
                <button
                  key={option.value || "all"}
                  type="button"
                  className={cx("chip", type === option.value && "is-active")}
                  aria-pressed={type === option.value}
                  onClick={() => changeType(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="catalogue__tools">
              <div className="search-field">
                <Search size={16} aria-hidden="true" />
                <label htmlFor="music-search" className="sr-only">
                  Search releases
                </label>
                <input
                  id="music-search"
                  type="search"
                  className="search-field__input"
                  placeholder="Search titles, artists, tags…"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  autoComplete="off"
                />
                {searchInput && (
                  <button type="button" className="search-field__clear" onClick={() => setSearchInput("")} aria-label="Clear search">
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="select-field">
                <label htmlFor="music-sort" className="sr-only">
                  Sort releases
                </label>
                <select
                  id="music-sort"
                  className="select select--sm"
                  value={sort}
                  onChange={(event) => changeSort(event.target.value)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div id="catalogue-grid" aria-busy={loading}>
            {error && !data ? (
              <ErrorState title="The catalogue could not load" message={error} onRetry={reload} />
            ) : !data ? (
              <CatalogueSkeleton />
            ) : items.length === 0 ? (
              <EmptyState
                title="No releases match those filters"
                message="Try a different release type or search term."
              >
                {hasFilters && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={clearFilters}>
                    <RefreshCw size={14} aria-hidden="true" /> Clear filters
                  </button>
                )}
              </EmptyState>
            ) : (
              <>
                <div className={cx("catalogue__grid", loading && "is-refreshing")}>
                  {items.map((release, index) => (
                    <Reveal key={release.id} delay={(index % 4) * 0.05}>
                      <ReleaseCard release={release} meta="type" eager={index < 3} />
                    </Reveal>
                  ))}
                </div>
                <Pagination
                  page={data.meta.page}
                  totalPages={data.meta.totalPages}
                  onChange={changePage}
                  label="Release pages"
                />
                <p className="catalogue__summary">
                  Showing {(data.meta.page - 1) * data.meta.limit + 1}–{Math.min(data.meta.page * data.meta.limit, total)} of{" "}
                  {total} releases
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
