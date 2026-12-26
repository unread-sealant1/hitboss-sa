import { ArrowUpRight, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "../components/Feedback";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { Reveal } from "../components/Reveal";
import { Seo, useSiteOrigin } from "../components/Seo";
import { SmartImage } from "../components/SmartImage";
import { useAsync } from "../hooks/useAsync";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { formatYear, linkPlatformLabel } from "../lib/format";
import { listProductions } from "../services/public";

const PAGE_SIZE = 10;

function ProductionsSkeleton() {
  return (
    <div className="productions-page__list" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div className="production-row production-row--skeleton" key={index}>
          <Skeleton className="production-row__art" />
          <div className="production-row__body">
            <Skeleton className="skeleton-card__line" />
            <Skeleton className="skeleton-card__line skeleton-card__line--wide" />
            <Skeleton className="skeleton-card__line" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Production portfolio: searchable, paginated credits with artwork, collaborators and links. */
export function ProductionsPage() {
  const origin = useSiteOrigin();
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);
  const [page, setPage] = useState(1);
  const initialSearch = useRef(true);

  useEffect(() => {
    if (initialSearch.current) {
      initialSearch.current = false;
      return;
    }
    setPage(1);
  }, [debouncedSearch]);

  const { data, loading, error, reload } = useAsync(
    (signal) => listProductions({ q: debouncedSearch || undefined, page, limit: PAGE_SIZE }, signal),
    [debouncedSearch, page]
  );

  const items = data?.items ?? [];
  const total = data?.meta.total ?? 0;

  const changePage = (next: number) => {
    setPage(next);
    document.getElementById("productions-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jsonLd = {
    "@type": "CollectionPage",
    name: "Productions — Hitboss SA",
    description: "Selected production credits, collaborations and releases by Hitboss SA.",
    url: `${origin}/productions`,
  };

  return (
    <>
      <Seo
        title="Productions"
        description="Selected production credits by Hitboss SA — Lekompo records, collaborations and releases produced, co-produced or written alongside South African artists."
        image="/assets/images/studio-detail.jpg"
        path="/productions"
        jsonLd={jsonLd}
      />

      <PageHeader
        eyebrow="Productions"
        title={
          <>
            BEHIND <em className="serif-accent">the records</em>
          </>
        }
        lead="Selected production credits — the records, releases and collaborations Hitboss SA has helped bring to life."
        image="/assets/images/studio-detail.jpg"
        aside={
          <span className="page-head__meta">
            {total} {total === 1 ? "credit" : "credits"}
          </span>
        }
      />

      <section className="section productions-page" id="productions-list">
        <div className="container">
          <div className="productions-page__toolbar">
            <div className="search-field search-field--wide">
              <Search size={16} aria-hidden="true" />
              <label htmlFor="productions-search" className="sr-only">
                Search productions
              </label>
              <input
                id="productions-search"
                type="search"
                className="search-field__input"
                placeholder="Search titles, credited artists, collaborators…"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                autoComplete="off"
              />
              {searchInput && (
                <button
                  type="button"
                  className="search-field__clear"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
            {debouncedSearch && (
              <p className="productions-page__result-note" aria-live="polite">
                {total} {total === 1 ? "result" : "results"} for “{debouncedSearch}”
              </p>
            )}
          </div>

          <div id="productions-grid" aria-busy={loading}>
            {error && !data ? (
              <ErrorState title="Productions could not load" message={error} onRetry={reload} />
            ) : !data ? (
              <ProductionsSkeleton />
            ) : items.length === 0 ? (
              <EmptyState title="No productions found" message="Try a different artist, title or collaborator.">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSearchInput("")}>
                  Clear search
                </button>
              </EmptyState>
            ) : (
              <>
                <div className={loading ? "productions-page__list is-refreshing" : "productions-page__list"}>
                  {items.map((production, index) => (
                    <Reveal key={production.id}>
                      <article className="production-row">
                        <div className="production-row__art">
                          <SmartImage
                            src={production.artwork}
                            alt={`${production.title} artwork`}
                            fallbackLabel={production.title}
                            width={600}
                            height={600}
                          />
                        </div>
                        <div className="production-row__body">
                          <div className="production-row__top">
                            <span className="production-row__index" aria-hidden="true">
                              {String((page - 1) * PAGE_SIZE + index + 1).padStart(2, "0")}
                            </span>
                            <span className="badge">{production.role || "Production"}</span>
                            {production.releaseDate && (
                              <span className="production-row__year">{formatYear(production.releaseDate)}</span>
                            )}
                          </div>
                          <h2 className="production-row__title">{production.title}</h2>
                          {production.creditedArtists.length > 0 && (
                            <p className="production-row__credit">
                              <span className="production-row__credit-label">Credited artists</span>
                              <span>{production.creditedArtists.join(", ")}</span>
                            </p>
                          )}
                          {production.collaborators.length > 0 && (
                            <p className="production-row__credit">
                              <span className="production-row__credit-label">Collaborators</span>
                              <span>{production.collaborators.join(", ")}</span>
                            </p>
                          )}
                          {production.description && <p className="production-row__desc">{production.description}</p>}
                          {production.highlights.length > 0 && (
                            <ul className="production-row__highlights">
                              {production.highlights.map((highlight) => (
                                <li key={highlight}>{highlight}</li>
                              ))}
                            </ul>
                          )}
                          {production.externalLinks.length > 0 && (
                            <div className="production-row__links">
                              {production.externalLinks.map((link) => (
                                <a
                                  key={`${link.platform}-${link.url}`}
                                  className="chip-link"
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {link.label || linkPlatformLabel(link.platform)}
                                  <ArrowUpRight size={13} aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </article>
                    </Reveal>
                  ))}
                </div>

                <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={changePage} label="Production pages" />
                <p className="catalogue__summary">
                  Showing {(data.meta.page - 1) * data.meta.limit + 1}–{Math.min(data.meta.page * data.meta.limit, total)} of{" "}
                  {total} credits
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
