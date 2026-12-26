import type { ReactNode } from "react";
import type { AdminFieldDef } from "../components/admin/fields";
import { Pill } from "../components/admin/ui";
import { SmartImage } from "../components/SmartImage";
import { SocialIcon } from "../components/SocialIcon";
import {
  EVENT_SERIES_LABELS,
  EVENT_SERIES_OPTIONS,
  EVENT_STATUS_LABELS,
  EVENT_STATUS_OPTIONS,
  MEDIA_CATEGORY_LABELS,
  MEDIA_CATEGORY_OPTIONS,
  MEDIA_TYPE_LABELS,
  MILESTONE_CATEGORY_LABELS,
  MILESTONE_CATEGORY_OPTIONS,
  PRESS_CATEGORY_LABELS,
  PRESS_CATEGORY_OPTIONS,
  RELEASE_TYPE_LABELS,
  RELEASE_TYPE_OPTIONS,
  SOCIAL_PLATFORM_LABELS,
  SOCIAL_PLATFORM_OPTIONS,
  VERIFICATION_LABELS,
  VERIFICATION_OPTIONS,
  type Option,
} from "../lib/constants";
import { formatDateShort, formatDateTime, joinNames, truncate } from "../lib/format";
import type { ResourceKey, VerificationStatus } from "../types";

/* -------------------------------------------------------------------------- */
/*  Config types                                                              */
/* -------------------------------------------------------------------------- */

export interface ResourceFilterDef {
  key: string;
  label: string;
  options: Option[];
}

export interface ResourceSortDef {
  value: string;
  label: string;
}

export interface ResourceColumn {
  key: string;
  label: string;
  render: (item: any) => ReactNode;
  className?: string;
}

export interface ResourceConfig {
  resource: ResourceKey;
  title: string;
  singular: string;
  description: string;
  searchPlaceholder: string;
  columns: ResourceColumn[];
  fields: AdminFieldDef[];
  filters: ResourceFilterDef[];
  sorts: ResourceSortDef[];
  defaultSort: string;
  rowTitle: (item: any) => string;
  /** Public path for "View on site" (only offered once the item is published). */
  viewPath?: (item: any) => string;
}

/* -------------------------------------------------------------------------- */
/*  Shared field groups                                                       */
/* -------------------------------------------------------------------------- */

function publishFields(): AdminFieldDef[] {
  return [
    {
      name: "published",
      label: "Published",
      type: "checkbox",
      section: "Visibility",
      defaultValue: false,
      help: "Off = hidden draft. On = visible on the public website (unless a future publish date is set).",
    },
    {
      name: "publishAt",
      label: "Scheduled publish date",
      type: "date",
      section: "Visibility",
      help: "Optional. While this date is in the future the item stays hidden, even when Published is on. Stored at midday UTC.",
    },
  ];
}

function provenanceFields(): AdminFieldDef[] {
  return [
    {
      name: "verificationStatus",
      label: "Verification status",
      type: "select",
      options: VERIFICATION_OPTIONS,
      defaultValue: "pending",
      section: "Provenance",
      help: "How confident are we that this information is accurate? “Pending” means it is awaiting artist confirmation.",
    },
    {
      name: "sourceUrl",
      label: "Source URL",
      type: "url",
      placeholder: "https://…",
      section: "Provenance",
      help: "Link to the primary source or reference that confirms this information.",
    },
    {
      name: "verificationNote",
      label: "Verification note",
      type: "textarea",
      rows: 2,
      section: "Provenance",
      help: "Internal note on what still needs confirming. Kept with the record.",
    },
  ];
}

/* -------------------------------------------------------------------------- */
/*  Shared filter definitions                                                 */
/* -------------------------------------------------------------------------- */

const PUBLISHED_FILTER: ResourceFilterDef = {
  key: "published",
  label: "Visibility",
  options: [
    { value: "true", label: "Published" },
    { value: "false", label: "Draft / hidden" },
  ],
};

const FEATURED_FILTER: ResourceFilterDef = {
  key: "featured",
  label: "Featured",
  options: [
    { value: "true", label: "Featured only" },
    { value: "false", label: "Not featured" },
  ],
};

const VERIFICATION_FILTER: ResourceFilterDef = {
  key: "verificationStatus",
  label: "Verification",
  options: VERIFICATION_OPTIONS.map((option) => ({ value: option.value, label: VERIFICATION_LABELS[option.value as VerificationStatus] })),
};

const TYPE_FILTER: ResourceFilterDef = {
  key: "type",
  label: "Type",
  options: [
    { value: "image", label: "Images" },
    { value: "video", label: "Videos" },
  ],
};

/* -------------------------------------------------------------------------- */
/*  Shared cell renderers                                                     */
/* -------------------------------------------------------------------------- */

function Thumb({ src, alt, label }: { src?: string | null; alt: string; label: string }) {
  return (
    <span className="ad-thumb">
      <SmartImage src={src} alt={alt} fallbackLabel={label} />
    </span>
  );
}

function MainCell({ thumb, title, sub }: { thumb?: { src?: string | null; label: string }; title: string; sub?: string }) {
  return (
    <div className="ad-cell-main">
      {thumb && <Thumb src={thumb.src} alt="" label={thumb.label} />}
      <span className="ad-cell-stack">
        <span className="ad-cell-title">{title}</span>
        {sub ? <span className="ad-cell-sub">{sub}</span> : null}
      </span>
    </div>
  );
}

function publishCell(item: { published?: boolean; publishAt?: string | null }) {
  if (!item.published) return <Pill tone="muted">Draft</Pill>;
  if (item.publishAt && new Date(item.publishAt).getTime() > Date.now()) {
    return <Pill tone="info">Scheduled · {formatDateShort(item.publishAt)}</Pill>;
  }
  return <Pill tone="success">Published</Pill>;
}

function verificationCell(item: { verificationStatus?: VerificationStatus }) {
  switch (item.verificationStatus) {
    case "verified":
      return <Pill tone="success">{VERIFICATION_LABELS.verified}</Pill>;
    case "reported":
      return <Pill tone="warning">{VERIFICATION_LABELS.reported}</Pill>;
    default:
      return <Pill tone="muted">{VERIFICATION_LABELS.pending}</Pill>;
  }
}

function featuredCell(item: { featured?: boolean }) {
  return item.featured ? <Pill tone="crimson">Featured</Pill> : <span className="ad-dim">—</span>;
}

const COL = {
  status: { key: "published", label: "Status", render: publishCell } as ResourceColumn,
  featured: { key: "featured", label: "Featured", render: featuredCell, className: "ad-col-optional" } as ResourceColumn,
  verification: { key: "verificationStatus", label: "Verification", render: verificationCell, className: "ad-col-optional" } as ResourceColumn,
  updated: {
    key: "updatedAt",
    label: "Last updated",
    render: (item: any) => <span className="ad-mono">{formatDateTime(item.updatedAt)}</span>,
    className: "ad-col-optional",
  } as ResourceColumn,
};

/* -------------------------------------------------------------------------- */
/*  Resource configurations                                                   */
/* -------------------------------------------------------------------------- */

const music: ResourceConfig = {
  resource: "music",
  title: "Music",
  singular: "Release",
  description: "Albums, EPs, singles, mixtapes and DJ mixes. Published releases appear in the catalogue, home page and streaming links.",
  searchPlaceholder: "Search title, artist or tag…",
  columns: [
    {
      key: "title",
      label: "Release",
      render: (item) => (
        <MainCell
          thumb={{ src: item.coverArtwork, label: item.title }}
          title={item.title}
          sub={joinNames(item.artists ?? []) || "No artist listed"}
        />
      ),
    },
    {
      key: "releaseType",
      label: "Type",
      render: (item) => <Pill tone="crimson">{RELEASE_TYPE_LABELS[item.releaseType as keyof typeof RELEASE_TYPE_LABELS] ?? item.releaseType}</Pill>,
    },
    { key: "releaseDate", label: "Release date", render: (item) => formatDateShort(item.releaseDate) },
    COL.status,
    COL.verification,
    COL.featured,
    COL.updated,
  ],
  fields: [
    { name: "title", label: "Release title", type: "text", required: true, section: "Release details", placeholder: "e.g. Lekompo Balcony Mix" },
    { name: "releaseType", label: "Release type", type: "select", options: RELEASE_TYPE_OPTIONS, defaultValue: "single", section: "Release details" },
    { name: "releaseDate", label: "Release date", type: "date", required: true, section: "Release details", help: "Used for sorting and the “latest releases” sections." },
    { name: "artists", label: "Artists", type: "tags", placeholder: "Hitboss SA\nFeatured artist", section: "Release details", help: "One artist per line. Include “Hitboss SA” as the primary artist where relevant." },
    { name: "featuredArtists", label: "Featured artists", type: "tags", placeholder: "One featured artist per line", section: "Release details" },
    { name: "description", label: "Description", type: "textarea", rows: 4, section: "Release details", placeholder: "Editorial description shown on the release page." },
    { name: "coverArtwork", label: "Cover artwork", type: "image", section: "Release details", help: "Square artwork recommended (e.g. 1500 × 1500). Upload new artwork or point to an existing file." },
    { name: "tracks", label: "Tracklist", type: "tracks", section: "Release details", help: "Add tracks in running order. Featured artists are comma separated." },
    { name: "streamingLinks", label: "Streaming links", type: "links", section: "Release details", help: "Spotify, Apple Music, YouTube, Audiomack and other verified listen links." },
    { name: "previewAudioUrl", label: "Preview audio URL", type: "url", placeholder: "https://…/preview.mp3", section: "Release details", help: "Optional direct link to an audio file (MP3 / M4A). Leave empty when no preview exists." },
    { name: "musicVideoYouTubeId", label: "Music video — YouTube ID", type: "text", placeholder: "e.g. dQw4w9WgXcQ", section: "Release details", help: "The 11-character YouTube video ID (not the full URL). Leave empty when there is no music video." },
    { name: "musicVideoUrl", label: "Music video — full URL", type: "url", placeholder: "https://www.youtube.com/watch?v=…", section: "Release details", help: "Optional full link used for “watch on YouTube” buttons." },
    { name: "tags", label: "Tags", type: "tags", placeholder: "lekompo\nbalcony-mix", section: "Release details", help: "One tag per line. Used for filtering and discovery." },
    { name: "featured", label: "Featured release", type: "checkbox", section: "Visibility", help: "Featured releases are prioritised for the home page hero and spotlight." },
    ...publishFields(),
    ...provenanceFields(),
  ],
  filters: [
    { key: "releaseType", label: "Type", options: RELEASE_TYPE_OPTIONS },
    PUBLISHED_FILTER,
    FEATURED_FILTER,
    VERIFICATION_FILTER,
  ],
  sorts: [
    { value: "newest", label: "Newest release date" },
    { value: "oldest", label: "Oldest release date" },
    { value: "title", label: "Title A–Z" },
    { value: "updated", label: "Recently updated" },
  ],
  defaultSort: "newest",
  rowTitle: (item) => item.title,
  viewPath: (item) => `/music/${item.slug}`,
};

const productions: ResourceConfig = {
  resource: "productions",
  title: "Productions",
  singular: "Production",
  description: "Production credits and collaborative works. These power the Selected Productions home section and the productions portfolio.",
  searchPlaceholder: "Search title, artist or collaborator…",
  columns: [
    {
      key: "title",
      label: "Production",
      render: (item) => (
        <MainCell
          thumb={{ src: item.artwork, label: item.title }}
          title={item.title}
          sub={joinNames(item.creditedArtists ?? [], 3) || "No credited artists"}
        />
      ),
    },
    { key: "role", label: "Role", render: (item) => item.role || "—" },
    { key: "releaseDate", label: "Date", render: (item) => formatDateShort(item.releaseDate, "—") },
    COL.status,
    COL.verification,
    { key: "order", label: "Order", render: (item) => <span className="ad-mono">{item.order ?? 0}</span>, className: "ad-col-optional" },
    COL.featured,
  ],
  fields: [
    { name: "title", label: "Title", type: "text", required: true, section: "Production details", placeholder: "e.g. Partnerer" },
    { name: "role", label: "Role", type: "text", section: "Production details", defaultValue: "Producer", placeholder: "Producer" },
    { name: "releaseDate", label: "Release date", type: "date", section: "Production details", help: "Optional. Shown as the year / date of the credit." },
    { name: "artwork", label: "Artwork", type: "image", section: "Production details" },
    { name: "creditedArtists", label: "Credited artists", type: "tags", placeholder: "One artist per line", section: "Production details", help: "The artists credited on the record." },
    { name: "collaborators", label: "Collaborators", type: "tags", placeholder: "One collaborator per line", section: "Production details", help: "Writers, featured acts, engineers and other collaborators." },
    { name: "description", label: "Description", type: "textarea", rows: 3, section: "Production details" },
    { name: "highlights", label: "Highlights", type: "tags", placeholder: "One highlight per line", section: "Production details", help: "Short factual bullet points (e.g. chart or radio notes). One per line." },
    { name: "externalLinks", label: "External links", type: "links", section: "Production details", help: "Listen or watch links for the record." },
    { name: "featured", label: "Featured production", type: "checkbox", section: "Visibility", help: "Featured credits appear in the Selected Productions section on the home page." },
    { name: "order", label: "Display order", type: "number", min: 0, defaultValue: "0", section: "Visibility", help: "Lower numbers appear first." },
    ...publishFields(),
    ...provenanceFields(),
  ],
  filters: [PUBLISHED_FILTER, FEATURED_FILTER, VERIFICATION_FILTER],
  sorts: [
    { value: "order", label: "Display order" },
    { value: "newest", label: "Newest release date" },
    { value: "title", label: "Title A–Z" },
  ],
  defaultSort: "order",
  rowTitle: (item) => item.title,
  viewPath: () => "/productions",
};

const collaborators: ResourceConfig = {
  resource: "collaborators",
  title: "Collaborators",
  singular: "Collaborator",
  description: "Artists, producers and creatives Hitboss SA has worked with. Featured collaborators appear in the home page marquee.",
  searchPlaceholder: "Search name, role or credit…",
  columns: [
    {
      key: "name",
      label: "Collaborator",
      render: (item) => (
        <MainCell thumb={{ src: item.image, label: item.name }} title={item.name} sub={item.role || "Collaborator"} />
      ),
    },
    {
      key: "notableCredits",
      label: "Notable credits",
      className: "ad-col-optional",
      render: (item) => <span className="ad-cell-sub">{truncate(joinNames(item.notableCredits ?? [], 3), 64) || "—"}</span>,
    },
    COL.status,
    COL.verification,
    { key: "order", label: "Order", render: (item) => <span className="ad-mono">{item.order ?? 0}</span>, className: "ad-col-optional" },
    COL.featured,
  ],
  fields: [
    { name: "name", label: "Name", type: "text", required: true, section: "Collaborator details", placeholder: "e.g. Shandesh" },
    { name: "role", label: "Role", type: "text", section: "Collaborator details", placeholder: "e.g. Artist, Producer, DJ" },
    { name: "description", label: "Description", type: "textarea", rows: 3, section: "Collaborator details" },
    { name: "image", label: "Image", type: "image", section: "Collaborator details", help: "Only upload imagery you have permission to use. Leave empty for a typographic placeholder." },
    { name: "notableCredits", label: "Notable credits", type: "tags", placeholder: "One credit per line", section: "Collaborator details" },
    { name: "featured", label: "Featured collaborator", type: "checkbox", section: "Visibility", help: "Featured collaborators are shown in the home page marquee." },
    { name: "order", label: "Display order", type: "number", min: 0, defaultValue: "0", section: "Visibility", help: "Lower numbers appear first." },
    ...publishFields(),
    ...provenanceFields(),
  ],
  filters: [PUBLISHED_FILTER, FEATURED_FILTER, VERIFICATION_FILTER],
  sorts: [
    { value: "order", label: "Display order" },
    { value: "name", label: "Name A–Z" },
    { value: "newest", label: "Recently added" },
  ],
  defaultSort: "order",
  rowTitle: (item) => item.name,
};

const events: ResourceConfig = {
  resource: "events",
  title: "Events",
  singular: "Event",
  description: "Upcoming appearances and past events. Future published events appear on the Events page and the home page.",
  searchPlaceholder: "Search title, venue or city…",
  columns: [
    {
      key: "title",
      label: "Event",
      render: (item) => (
        <MainCell
          thumb={{ src: item.posterImage, label: item.title }}
          title={item.title}
          sub={[item.venue, item.city].filter(Boolean).join(", ") || "Venue TBC"}
        />
      ),
    },
    {
      key: "series",
      label: "Series",
      render: (item) => <span className="ad-cell-sub">{EVENT_SERIES_LABELS[item.series as keyof typeof EVENT_SERIES_LABELS] ?? item.series}</span>,
    },
    {
      key: "date",
      label: "Date",
      render: (item) => (
        <span className="ad-cell-stack">
          <span>{formatDateShort(item.date)}</span>
          {item.endDate ? <span className="ad-cell-sub">to {formatDateShort(item.endDate)}</span> : null}
        </span>
      ),
    },
    {
      key: "eventStatus",
      label: "Event status",
      render: (item) => {
        const status = item.eventStatus as keyof typeof EVENT_STATUS_LABELS;
        const tone = status === "cancelled" ? "danger" : status === "postponed" ? "warning" : "muted";
        return <Pill tone={tone}>{EVENT_STATUS_LABELS[status] ?? status}</Pill>;
      },
    },
    COL.status,
    COL.verification,
    { key: "order", label: "Order", render: (item) => <span className="ad-mono">{item.order ?? 0}</span>, className: "ad-col-optional" },
    COL.featured,
  ],
  fields: [
    { name: "title", label: "Event title", type: "text", required: true, section: "Event details", placeholder: "e.g. Lekompo Balcony Mix 11" },
    { name: "series", label: "Series", type: "select", options: EVENT_SERIES_OPTIONS, defaultValue: "appearance", section: "Event details" },
    { name: "date", label: "Event date", type: "date", required: true, section: "Event details", help: "Events dated today or later are listed as upcoming." },
    { name: "endDate", label: "End date", type: "date", section: "Event details", help: "Optional. Use for multi-day festivals." },
    { name: "venue", label: "Venue", type: "text", section: "Event details", placeholder: "e.g. Polokwane Rugby Field" },
    { name: "city", label: "City / town", type: "text", section: "Event details", placeholder: "e.g. Polokwane" },
    { name: "province", label: "Province", type: "text", section: "Event details", defaultValue: "Limpopo" },
    { name: "country", label: "Country", type: "text", section: "Event details", defaultValue: "South Africa" },
    { name: "description", label: "Description", type: "textarea", rows: 3, section: "Event details" },
    { name: "posterImage", label: "Poster image", type: "image", section: "Event details" },
    { name: "ticketUrl", label: "Ticket URL", type: "url", placeholder: "https://…", section: "Event details", help: "Only add a verified ticketing link. Leave empty when tickets are not on sale." },
    { name: "eventStatus", label: "Event status", type: "select", options: EVENT_STATUS_OPTIONS, defaultValue: "scheduled", section: "Event details" },
    { name: "featured", label: "Featured event", type: "checkbox", section: "Visibility", help: "Featured upcoming events are prioritised on the home page." },
    { name: "order", label: "Display order", type: "number", min: 0, defaultValue: "0", section: "Visibility", help: "Used to break ties when events share a date." },
    ...publishFields(),
    ...provenanceFields(),
  ],
  filters: [
    { key: "series", label: "Series", options: EVENT_SERIES_OPTIONS },
    { key: "eventStatus", label: "Event status", options: EVENT_STATUS_OPTIONS },
    PUBLISHED_FILTER,
    FEATURED_FILTER,
    VERIFICATION_FILTER,
  ],
  sorts: [
    { value: "newest", label: "Newest date first" },
    { value: "oldest", label: "Oldest date first" },
    { value: "title", label: "Title A–Z" },
  ],
  defaultSort: "newest",
  rowTitle: (item) => item.title,
  viewPath: () => "/events",
};

const media: ResourceConfig = {
  resource: "media",
  title: "Media",
  singular: "Media item",
  description: "Images and videos for the gallery, home page video showcase and brand visuals. Use only authentic or licensed media.",
  searchPlaceholder: "Search title, caption, tag or series…",
  columns: [
    {
      key: "title",
      label: "Media",
      render: (item) => (
        <MainCell
          thumb={{ src: item.image, label: item.title }}
          title={item.title}
          sub={MEDIA_CATEGORY_LABELS[item.category as keyof typeof MEDIA_CATEGORY_LABELS] ?? item.category}
        />
      ),
    },
    {
      key: "type",
      label: "Type",
      render: (item) => <Pill tone={item.type === "video" ? "crimson" : "muted"}>{MEDIA_TYPE_LABELS[item.type as keyof typeof MEDIA_TYPE_LABELS] ?? item.type}</Pill>,
    },
    { key: "series", label: "Series", className: "ad-col-optional", render: (item) => <span className="ad-cell-sub">{item.series || "—"}</span> },
    { key: "date", label: "Date", className: "ad-col-optional", render: (item) => formatDateShort(item.date, "—") },
    COL.status,
    { key: "order", label: "Order", render: (item) => <span className="ad-mono">{item.order ?? 0}</span>, className: "ad-col-optional" },
    COL.featured,
  ],
  fields: [
    { name: "title", label: "Title", type: "text", required: true, section: "Media details" },
    { name: "type", label: "Media type", type: "select", options: [{ value: "image", label: "Image" }, { value: "video", label: "Video" }], defaultValue: "image", section: "Media details" },
    { name: "category", label: "Category", type: "select", options: MEDIA_CATEGORY_OPTIONS, defaultValue: "brand", section: "Media details" },
    { name: "image", label: "Thumbnail / image", type: "image", section: "Media details", help: "For videos this is the poster image shown in the gallery." },
    { name: "videoUrl", label: "Video file URL", type: "url", placeholder: "https://…/clip.mp4", section: "Media details", help: "Direct link to an MP4 / WebM file. Leave empty when using a YouTube video." },
    { name: "youtubeId", label: "YouTube video ID", type: "text", placeholder: "e.g. dQw4w9WgXcQ", section: "Media details", help: "The 11-character YouTube video ID for video items hosted on YouTube." },
    { name: "caption", label: "Caption", type: "textarea", rows: 2, section: "Media details" },
    { name: "credit", label: "Credit", type: "text", placeholder: "e.g. Photo: Supplied", section: "Media details", help: "Photographer or source credit shown with the item." },
    { name: "series", label: "Series / collection", type: "text", placeholder: "e.g. Official visualisers", section: "Media details", help: "Optional grouping, e.g. “Official visualisers” or “Lekompo Mixes”." },
    { name: "date", label: "Date", type: "date", section: "Media details", help: "Optional date associated with the item." },
    { name: "tags", label: "Tags", type: "tags", section: "Media details", help: "One tag per line." },
    { name: "featured", label: "Featured item", type: "checkbox", section: "Visibility", help: "Featured videos are prioritised for the home page showcase." },
    { name: "order", label: "Display order", type: "number", min: 0, defaultValue: "0", section: "Visibility", help: "Lower numbers appear first." },
    ...publishFields(),
    ...provenanceFields(),
  ],
  filters: [
    TYPE_FILTER,
    { key: "category", label: "Category", options: MEDIA_CATEGORY_OPTIONS },
    PUBLISHED_FILTER,
    FEATURED_FILTER,
    VERIFICATION_FILTER,
  ],
  sorts: [
    { value: "order", label: "Display order" },
    { value: "newest", label: "Newest date first" },
    { value: "title", label: "Title A–Z" },
  ],
  defaultSort: "order",
  rowTitle: (item) => item.title,
  viewPath: () => "/media",
};

const milestones: ResourceConfig = {
  resource: "milestones",
  title: "Career milestones",
  singular: "Milestone",
  description: "The interactive career timeline on the About page. Published milestones appear in chronological order.",
  searchPlaceholder: "Search title, year or description…",
  columns: [
    {
      key: "year",
      label: "Year",
      render: (item) => <span className="ad-year">{item.year}</span>,
    },
    {
      key: "title",
      label: "Milestone",
      render: (item) => <MainCell title={item.title} sub={truncate(item.description ?? "", 90)} />,
    },
    {
      key: "category",
      label: "Category",
      render: (item) => (
        <Pill tone="crimson">{MILESTONE_CATEGORY_LABELS[item.category as keyof typeof MILESTONE_CATEGORY_LABELS] ?? item.category}</Pill>
      ),
    },
    COL.status,
    COL.verification,
    { key: "order", label: "Order", render: (item) => <span className="ad-mono">{item.order ?? 0}</span>, className: "ad-col-optional" },
  ],
  fields: [
    { name: "year", label: "Year label", type: "text", required: true, section: "Milestone", placeholder: "e.g. 2024 or 2024–2025" },
    { name: "sortYear", label: "Sort year", type: "number", required: true, min: 1950, max: 2100, section: "Milestone", placeholder: "2024", help: "A whole number used to order the timeline (1950–2100)." },
    { name: "title", label: "Title", type: "text", required: true, section: "Milestone" },
    { name: "category", label: "Category", type: "select", options: MILESTONE_CATEGORY_OPTIONS, defaultValue: "other", section: "Milestone" },
    { name: "description", label: "Description", type: "textarea", rows: 4, required: true, section: "Milestone" },
    { name: "order", label: "Order within year", type: "number", min: 0, defaultValue: "0", section: "Visibility", help: "Lower numbers appear first when milestones share a year." },
    ...publishFields(),
    ...provenanceFields(),
  ],
  filters: [
    { key: "category", label: "Category", options: MILESTONE_CATEGORY_OPTIONS },
    PUBLISHED_FILTER,
    VERIFICATION_FILTER,
  ],
  sorts: [
    { value: "chronological", label: "Chronological" },
    { value: "newest", label: "Newest first" },
  ],
  defaultSort: "chronological",
  rowTitle: (item) => item.title,
  viewPath: () => "/about#timeline",
};

const press: ResourceConfig = {
  resource: "press",
  title: "Press",
  singular: "Press item",
  description: "Interviews, features and news coverage. Featured items lead the Press section on the home page.",
  searchPlaceholder: "Search headline, publication or excerpt…",
  columns: [
    {
      key: "title",
      label: "Headline",
      render: (item) => (
        <MainCell
          title={item.title}
          sub={item.author ? `By ${item.author}` : truncate(item.excerpt ?? "", 80) || "—"}
        />
      ),
    },
    { key: "publication", label: "Publication", render: (item) => <span className="ad-cell-sub">{item.publication}</span> },
    {
      key: "category",
      label: "Category",
      render: (item) => <Pill tone="crimson">{PRESS_CATEGORY_LABELS[item.category as keyof typeof PRESS_CATEGORY_LABELS] ?? item.category}</Pill>,
    },
    { key: "date", label: "Date", render: (item) => formatDateShort(item.date) },
    COL.status,
    COL.verification,
    COL.featured,
  ],
  fields: [
    { name: "title", label: "Headline", type: "text", required: true, section: "Article", placeholder: "The article’s headline" },
    { name: "publication", label: "Publication", type: "text", required: true, section: "Article", placeholder: "e.g. TshisaLIVE" },
    { name: "author", label: "Author", type: "text", section: "Article" },
    { name: "date", label: "Publication date", type: "date", required: true, section: "Article" },
    { name: "url", label: "Article URL", type: "url", required: true, placeholder: "https://…", section: "Article", help: "Link to the original article. Verify the link opens before publishing." },
    { name: "category", label: "Category", type: "select", options: PRESS_CATEGORY_OPTIONS, defaultValue: "feature", section: "Article" },
    { name: "excerpt", label: "Excerpt", type: "textarea", rows: 3, section: "Article", help: "A short quote or summary from the article." },
    { name: "image", label: "Image", type: "image", section: "Article", help: "Optional. Use imagery you have permission to publish; leave empty for a text-led card." },
    { name: "featured", label: "Featured press item", type: "checkbox", section: "Visibility", help: "Featured items are prioritised on the home page and given the lead card." },
    { name: "order", label: "Display order", type: "number", min: 0, defaultValue: "0", section: "Visibility", help: "Lower numbers appear first." },
    ...publishFields(),
    ...provenanceFields(),
  ],
  filters: [
    { key: "category", label: "Category", options: PRESS_CATEGORY_OPTIONS },
    PUBLISHED_FILTER,
    FEATURED_FILTER,
    VERIFICATION_FILTER,
  ],
  sorts: [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
  ],
  defaultSort: "newest",
  rowTitle: (item) => item.title,
};

const socials: ResourceConfig = {
  resource: "socials",
  title: "Social links",
  singular: "Social link",
  description: "Official social profiles and streaming platforms shown in the footer and on the home page. Only list verified profiles.",
  searchPlaceholder: "Search label, handle or platform…",
  columns: [
    {
      key: "label",
      label: "Profile",
      render: (item) => (
        <div className="ad-cell-main">
          <span className="ad-social-mark">
            <SocialIcon platform={item.platform} size={17} />
          </span>
          <span className="ad-cell-stack">
            <span className="ad-cell-title">{item.label}</span>
            <span className="ad-cell-sub">{SOCIAL_PLATFORM_LABELS[item.platform as keyof typeof SOCIAL_PLATFORM_LABELS] ?? item.platform}</span>
          </span>
        </div>
      ),
    },
    { key: "handle", label: "Handle", render: (item) => <span className="ad-mono">{item.handle || "—"}</span> },
    {
      key: "url",
      label: "URL",
      className: "ad-col-optional",
      render: (item) => (
        <a className="ad-ext-link" href={item.url} target="_blank" rel="noopener noreferrer">
          {truncate(item.url.replace(/^https?:\/\/(www\.)?/, ""), 38)}
        </a>
      ),
    },
    {
      key: "published",
      label: "Status",
      render: (item) => (item.published ? <Pill tone="success">Visible</Pill> : <Pill tone="muted">Hidden</Pill>),
    },
    { key: "order", label: "Order", render: (item) => <span className="ad-mono">{item.order ?? 0}</span>, className: "ad-col-optional" },
  ],
  fields: [
    { name: "platform", label: "Platform", type: "select", options: SOCIAL_PLATFORM_OPTIONS, defaultValue: "instagram", section: "Social profile" },
    { name: "label", label: "Label", type: "text", required: true, section: "Social profile", placeholder: "e.g. Instagram" },
    { name: "handle", label: "Handle", type: "text", section: "Social profile", placeholder: "e.g. @hitboss_rsa" },
    { name: "url", label: "Profile URL", type: "url", required: true, section: "Social profile", placeholder: "https://…", help: "The full official profile link." },
    { name: "order", label: "Display order", type: "number", min: 0, defaultValue: "0", section: "Social profile", help: "Lower numbers appear first." },
    { name: "published", label: "Visible on website", type: "checkbox", defaultValue: true, section: "Social profile", help: "Turn off to hide the link everywhere without deleting it." },
  ],
  filters: [
    { key: "platform", label: "Platform", options: SOCIAL_PLATFORM_OPTIONS },
    { key: "published", label: "Visibility", options: [{ value: "true", label: "Visible" }, { value: "false", label: "Hidden" }] },
  ],
  sorts: [
    { value: "order", label: "Display order" },
    { value: "newest", label: "Recently added" },
  ],
  defaultSort: "order",
  rowTitle: (item) => item.label,
};

export const RESOURCE_CONFIGS: Record<ResourceKey, ResourceConfig> = {
  music,
  productions,
  collaborators,
  events,
  media,
  milestones,
  press,
  socials,
};
