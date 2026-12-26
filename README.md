# Hitboss SA — Official Artist Website

Cinematic official website, admin CMS and REST API for **Hitboss SA** (Clarence Mangena) — Lekompo producer, DJ and founder of the Lekompo Balcony Mix.

> **Developed by CM Software Solutions**

The project is a full-stack monorepo-style repository with three pieces:

| Part | Folder | Stack | Local URL |
| --- | --- | --- | --- |
| Public website + admin CMS | `client/` | React 18, Vite 6, TypeScript, React Router 6, Framer Motion, Lucide icons, hand-written CSS | http://localhost:5173 |
| REST API + auth + uploads | `server/` | Node.js, Express 4, TypeScript, Mongoose 8, Zod, JWT, bcrypt, Multer, Cloudinary (optional) | http://localhost:5000 |
| Tooling | root + `scripts/` | npm scripts, `concurrently`, catalogue/art/sitemap generators | — |

No Next.js, Tailwind, Bootstrap or generic UI-kit builders are used. Every visual is custom CSS built on the brand palette (`#080808`, `#121212`, `#C8102E`, `#F5F5F5`, `#929292`) with self-hosted fonts (`Anton`, `Space Grotesk`, `Instrument Serif` via `@fontsource`).

---

## Table of contents

1. [Highlights](#highlights)
2. [Repository structure](#repository-structure)
3. [Quick start](#quick-start)
4. [Environment variables](#environment-variables)
5. [Seeding & demo data](#seeding--demo-data)
6. [Admin CMS](#admin-cms)
7. [API reference](#api-reference)
8. [Media & uploads](#media--uploads)
9. [Content authenticity & verification](#content-authenticity--verification)
10. [Security, SEO, accessibility & performance](#security-seo-accessibility--performance)
11. [Deployment](#deployment)
12. [Scripts](#scripts)
13. [Verification & known limitations](#verification--known-limitations)
14. [Credits](#credits)

---

## Highlights

**Public website**

- **Home** — cinematic hero (“THE SOUND. THE CULTURE. THE MOVEMENT.”, *Explore the music* / *Book Hitboss* CTAs, scroll indicator) followed by 11 content sections with varied, asymmetric compositions: featured release, artist intro, latest releases, selected productions, video showcase, Lekompo Balcony Mix feature, upcoming/past appearances, collaborators, press, social follow and a crimson booking call-to-action.
- **About** — editorial biography, quote block, interactive career timeline, press sources and a verification note.
- **Music** — filterable catalogue (type, role, year, search, sort), featured release, release cards, and a dedicated **release detail page** per title (`/music/:slug`) with artwork, credits, streaming links and YouTube embeds.
- **Productions** — production-credit portfolio with role filters and links to related releases.
- **Events** — upcoming and past appearances (Lekompo Mix series and others); empty states explain when nothing is announced.
- **Media** — filterable masonry gallery with lightbox (keyboard navigation, focus handling) and YouTube video playback (lazy “lite” embed).
- **Lekompo Balcony Mix** — dedicated page with the story, video, related releases, gallery and booking CTA; copy is editable from admin settings.
- **Bookings / Contact** (`/book`) — validated enquiry form with category pre-selection (`?category=performance|production|collaboration|partnership|general`), optional event date/location/budget, consent, honeypot + timing spam protection, duplicate suppression, and a reference number on success.
- **Newsletter** (`/newsletter`) — validated subscribe form with consent, duplicate handling, and an explicit-confirmation unsubscribe flow (`/newsletter?token=…`).
- **Extras** — custom 404, skip link, scroll progress bar, reduced-motion support, per-page SEO tags, JSON-LD, `sitemap.xml`, `robots.txt`, web manifest.

**Admin CMS (“Studio CMS”, `/admin`)**

- Overview with live counts (new enquiries, subscribers, published releases, upcoming events), content library links, recent bookings/subscribers and latest content.
- Full create / edit / delete for **music releases, productions, collaborators, events, media items, career milestones, press items and social links** — including publish/unpublish, scheduled publishing (`publishAt`), featured flags, ordering, image upload and content-provenance fields.
- Custom editors for **biography** (including repeatable sections/lists), **site settings** (Site / SEO & sharing / Balcony Mix tabs with per-tab drafts), **bookings** (status workflow, internal notes, detail drawer), **newsletter subscribers** (status tabs, search, CSV export, resubscribe/unsubscribe, delete) and **my profile**.
- **Admin accounts** (super admin only): create/disable editors and admins with server-enforced guards.

---

## Repository structure

```text
hitbossSA/
├─ package.json                 Root scripts (dev, build, seed, sitemap, start)
├─ README.md
├─ .gitignore
├─ scripts/
│  ├─ build-catalog.mjs         Research pipeline: iTunes Lookup API + YouTube → catalog.generated.ts + artwork/thumbs
│  ├─ generate-art.mjs          Procedural atmospheric brand imagery → client/public/assets/images
│  └─ generate-sitemap.mjs      Static sitemap generator (SITE_URL override)
├─ client/                      React + Vite + TypeScript front end
│  ├─ index.html                Base meta/OG tags, preload, no-JS fallback
│  ├─ vercel.json               SPA rewrites, cache + security headers
│  ├─ vite.config.ts            Dev/preview proxy (/api, /uploads), manual chunks
│  ├─ .env.example
│  ├─ public/
│  │  ├─ favicon.svg, site.webmanifest, robots.txt, sitemap.xml
│  │  └─ assets/
│  │     ├─ images/             Official artist photography, OG share image + procedural brand atmosphere (13 JPGs)
│  │     ├─ covers/             Authentic release artwork from the Apple Music catalogue
│  │     └─ thumbs/             YouTube video thumbnails
│  └─ src/
│     ├─ main.tsx, App.tsx      Providers, lazy routes, CSS import order
│     ├─ lib/                   api.ts (fetch wrapper, ApiError), admin.ts, constants.ts, format.ts
│     ├─ services/              public.ts, admin.ts (typed API clients)
│     ├─ hooks/                 useAsync, useDebouncedValue, useLockBodyScroll, useMediaQuery
│     ├─ context/               AuthContext (session token), SiteContext, ToastContext
│     ├─ layouts/               PublicLayout, Header, Footer, AdminLayout, RequireAdmin
│     ├─ components/            Shared UI (Lightbox, LiteYouTube, NewsletterForm, ReleaseCard, Seo, Reveal, …)
│     │  └─ admin/              ResourceManager, fields (image picker, pairs, link/track rows), ui (Drawer, Confirm, Pill, …)
│     ├─ configs/resources.tsx  Field/column/filter definitions for the 8 CRUD resources
│     ├─ pages/                 Home sections (pages/home/*), public pages, pages/admin/*
│     ├─ styles/                global.css, layout.css, home.css, components.css, pages.css, forms.css, admin.css
│     └─ types/index.ts         Shared TypeScript models
└─ server/                      Express + Mongoose REST API
   ├─ .env.example
   ├─ tsconfig.json
   └─ src/
      ├─ index.ts               Boot: DB connect (memory fallback + demo seed in dev), HTTP server, graceful shutdown
      ├─ app.ts                 Helmet, CORS allowlist, JSON limits, sanitisation, logging, rate limits, routes, error handler
      ├─ config/                env.ts, db.ts, cloudinary.ts, logger.ts
      ├─ models/                Mongoose schemas (MusicRelease, Production, Collaborator, Event, MediaItem,
      │                         PressPublication, CareerMilestone, SocialLink, Biography, SiteSetting, Admin,
      │                         Booking, Subscriber) with indexes
      ├─ validators/            Zod schemas (public.ts, admin.ts, content.ts, common.ts)
      ├─ middleware/            auth (JWT + roles), validate, rateLimit, upload, sanitize, error
      ├─ controllers/           publicController, crudFactory, adminController, authController,
      │                         bookingController, newsletterController
      ├─ routes/                public.ts (/api), admin.ts (/api/admin)
      ├─ seed/                  data.ts (curated content), catalog.generated.ts, seed.ts, run.ts
      └─ utils/                 ApiError, apiResponse, asyncHandler, slug, tokens, visibility, sanitize
```

---

## Quick start

**Prerequisites:** Node.js 20+ (verified on Node 26) with npm. MongoDB is **not** required for local development.

```bash
# 1. Install dependencies (three separate installs)
npm install
npm --prefix server install
npm --prefix client install

# 2. (Optional) create environment files
copy server\.env.example server\.env      # macOS/Linux: cp
copy client\.env.example client\.env

# 3. Start API (:5000) and client (:5173) together
npm run dev
```

- Public site: **http://localhost:5173**
- Admin CMS: **http://localhost:5173/admin/login**

### Demo mode (no database configured)

If `MONGODB_URI` is blank in development, the API automatically:

1. boots an in-memory MongoDB via `mongodb-memory-server` (the MongoDB binary is downloaded and cached on first run),
2. seeds the full demo content set (242 records) plus an administrator,
3. prints the **demo admin credentials once** in the server console:

```text
 DEMO ADMIN CREDENTIALS (in-memory mode — shown once per run)
   Email:    admin@hitbosssa.local
   Password: <random per run, or ADMIN_PASSWORD from server/.env>
```

In-memory data **resets on every server restart**, and an ephemeral JWT secret is generated (sessions reset too). Set `ADMIN_PASSWORD` (and `JWT_SECRET`) in `server/.env` if you want stable credentials between restarts. The client dev server proxies `/api` and `/uploads` to `http://localhost:5000` (override with `VITE_DEV_API_TARGET`).

> The first in-memory start downloads the MongoDB binary used by `mongodb-memory-server` (cached afterwards under `node_modules/.cache`, so subsequent starts are quick). This requires an internet connection once.

### Persistent local database

1. Create a free MongoDB Atlas cluster (or run MongoDB locally) and copy the connection string.
2. Put it in `server/.env` as `MONGODB_URI=…`, set `JWT_SECRET` and `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. Seed once: `npm run seed -- --fresh`.
4. `npm run dev`.

---

## Environment variables

### Server — `server/.env` (see `server/.env.example`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | prod | `development` | `production` disables the in-memory DB and the dev stack traces. |
| `PORT` | no | `5000` | API port (Render injects its own). |
| `MONGODB_URI` | prod | — | MongoDB / Atlas connection string. Blank in dev = in-memory demo DB. **Must be set in production.** |
| `JWT_SECRET` | prod | random in dev | Signing secret for admin JWTs. **Must be set in production** (server refuses to start otherwise). Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `JWT_EXPIRES_IN` | no | `8h` | Admin session lifetime. |
| `CORS_ORIGINS` | prod | `http://localhost:5173,http://localhost:4173` | Comma-separated browser origins allowed to call the API. Add your production front-end URL. |
| `ADMIN_EMAIL` | no | `admin@hitbosssa.local` | Seed administrator email. |
| `ADMIN_PASSWORD` | no | random, printed once | Seed administrator password (min 8 chars). Blank = strong random password printed once by the seed. |
| `ADMIN_NAME` | no | `Site Administrator` | Seed administrator display name. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | prod (recommended) | — | When all three are set, uploads go to Cloudinary. Otherwise they are written to `server/uploads/` (development fallback only). |
| `CLOUDINARY_FOLDER` | no | `hitboss-sa` | Cloudinary folder for uploads. |
| `SITE_URL` | no | `http://localhost:5173` | Informational site URL used by the server. |

### Client — `client/.env` (see `client/.env.example`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | prod | *(empty)* | Base URL of the deployed API, no trailing slash, e.g. `https://hitboss-sa-api.onrender.com`. Blank in dev uses the Vite proxy. Uploaded media (`/uploads/...`) is resolved against this origin. |

`VITE_DEV_API_TARGET` (shell env, not in `.env`) can override the dev/preview proxy target (default `http://localhost:5000`). `SITE_URL` is also read by `npm run sitemap`.

---

## Seeding & demo data

```bash
npm run seed              # idempotent upsert of content (keeps existing admins)
npm run seed -- --fresh   # wipes content collections and reseeds from scratch
```

With `MONGODB_URI` set, the script seeds that database. Without it (development only) it seeds a temporary in-memory database that disappears when the script exits — the API does its own in-memory auto-seed on boot. In production the server never auto-seeds; run the seed once from your machine against Atlas.

| Collection | Records in seed | Provenance |
| --- | --- | --- |
| Music releases | 100 | `verified` — metadata/artwork from the Apple Music catalogue (artist ID 1680671266 and featured-artist song search), curated notes for the most recent and notable releases and factual auto-notes for the rest |
| Productions | 19 | 11 `verified`, 8 `reported` (credits cited in press; release details/artwork awaiting confirmation) |
| Collaborating artists | 23 | `verified` |
| Events | 11 | 7 `verified`, 4 `reported` — 2026 appearances, Lekompo Balcony Mix 9 and Mix 10, Lekompo Mix 11, Hitboss Homecoming, The Lust Hour, ARMC 2026 and others (see Events provenance below) |
| Media items | 35 | `verified` — 2 official artist photographs + 13 YouTube videos + 12 cover artworks + 8 brand artwork items |
| Career milestones | 23 | 18 `verified`, 5 `reported` — includes UMA 2026 nominations and Best Producer win, Thobela FM Sepedi Music Awards, ARMC 2026 speaker, Balcony Mix 9/10 and Hitboss Homecoming |
| Press items | 24 | 21 `verified`, 3 `reported` — adds UMA winners/nominations coverage, Bolo, Music In Africa, Daily Sun/Thobela FM, Zatunes, Afro House King and Saffarazzi |
| Social links | 7 | Official profile URLs (Instagram, TikTok, YouTube, Spotify, Apple Music, Audiomack, Facebook) |
| Biography + site settings | 1 + 3 | Site, SEO, Balcony Mix keys |
| Administrator | 1 | Created from `ADMIN_*` env values |

`--fresh` also removes admin accounts and recreates the seed administrator from `ADMIN_*`.

---

## Admin CMS

Sign in at `/admin/login` with an administrator account. The token is kept in `sessionStorage` (`hitboss_admin_token`) and sent as `Authorization: Bearer …`; every admin request re-validates the account against the database, so deactivated or demoted accounts lose access immediately.

| Route | Module | Capabilities |
| --- | --- | --- |
| `/admin` | Overview | Metrics (new booking enquiries, newsletter subscribers, published releases, upcoming events), content-library counts, recent bookings & subscribers, upcoming events, latest releases. |
| `/admin/music` | Music releases | CRUD, artwork upload, type (album/single/EP/mixtape/visual), artists & featured artists, release date, label, credits, streaming links, track list, YouTube ID, featured flag, publish + schedule, provenance fields. |
| `/admin/productions` | Production credits | CRUD, role, credited artists, linked release, year, artwork, featured/order, publish + provenance. |
| `/admin/collaborators` | Collaborating artists | CRUD, name, slug, role, image, bio, links, order, publish + provenance. |
| `/admin/events` | Events | CRUD, series, status, date/time, venue, city, province, ticket/RSVP links, poster, featured, publish + provenance. |
| `/admin/media` | Media gallery | CRUD for images and videos, category, uploaded image or URL, YouTube ID, caption, credit, series, date, tags, featured/order, publish + provenance. |
| `/admin/milestones` | Career milestones | CRUD, year, category, title, description, source URL, order, publish + provenance. |
| `/admin/press` | Press items | CRUD, publication, headline, excerpt, date, category, URL, image, featured, publish + provenance. |
| `/admin/socials` | Social links | CRUD, platform, label, handle, URL, order, visibility toggle. |
| `/admin/biography` | Biography | Headline, intro, paragraphs, quote, repeatable sections and list items, facts strip, photo, save-state indicator |
| `/admin/settings` | Site settings | Tabs **Site** (brand, tagline, booking email/note, availability, location, credit), **SEO & sharing** (default title, template, description, keywords, OG image, site URL) and **Balcony Mix** (page hero copy, story, video, CTA). Per-tab drafts, unsaved-change dots, Reset, Save. |
| `/admin/bookings` | Bookings / enquiries | Status tabs synced to `?status=`, search, pagination, detail drawer with full enquiry, status workflow, internal notes, delete (super admin). |
| `/admin/subscribers` | Newsletter | All / Subscribed / Unsubscribed tabs with counts, search, CSV export, mark unsubscribed/resubscribed, delete (super admin). |
| `/admin/accounts` | Admin accounts | **Super admin only.** Create admins/editors, change role, reset password, activate/deactivate, delete. |
| `/admin/profile` | My profile | Update display name, change own password (requires current password). |

### Roles & guards

| Capability | `editor` | `super_admin` |
| --- | --- | --- |
| View overview, manage and publish all content, biography, settings, bookings, subscribers | Yes | Yes |
| Delete content items, bookings, subscribers | No (buttons hidden, API returns 403) | Yes |
| View / create / edit / delete admin accounts | No (nav hidden, page shows “Super admin access only”, API 403) | Yes |

- Passwords hashed with **bcrypt** (cost 12); password minimum 8 characters.
- Self-protection guardrails: you cannot delete your own account, change your own role or deactivate yourself; the API refuses to leave the system without at least one active super admin.
- Sign out clears the session token and returns to `/admin/login`; protected routes redirect back after sign-in.
- Mobile admin: the sidebar becomes an off-canvas drawer with backdrop and Escape-to-close; data tables scroll horizontally; drawers go full-width.

### Publishing model

Every content item has `published` and optional `publishAt`. Public APIs only expose items where `published = true` **and** (`publishAt` is empty or in the past), so scheduling a future `publishAt` hides the item until that moment. Verified slugs are generated once on create and stay stable when the title changes.

---

## API reference

Base URL: `http://localhost:5000/api` (dev).

**Response envelope**

- Success: `{ "success": true, "data": … }`, paginated lists add `"meta": { page, limit, total, totalPages, hasMore }` (bookings meta also carries `newCount`; subscribers meta carries `counts.subscribed` / `counts.unsubscribed`).
- Error: `{ "success": false, "message": "…", "errors"?: [{ "field", "message" }] }`. Zod validation failures return `422` with `"Please check the highlighted fields and try again."`.

### Public endpoints (`/api`)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | Status, uptime, timestamp. |
| GET | `/site` | Public settings (site, seo, balconyMix) + visible social links. |
| GET | `/home` | Aggregated home payload (hero/latest releases, productions, videos, events, press, collaborators, socials, settings). |
| GET | `/music` | Paginated published releases (`limit` max 48). Filters: `type` (release type), `featured=true`, `tag`, `q` (title/artists/tags search), `sort` = `newest` (default), `oldest` or `title`. |
| GET | `/music/:slug` | Single published release. |
| GET | `/productions` | Paginated production credits (`featured=true`, `q` search, `limit` max 48). |
| GET | `/productions/:slug` | Single published production. |
| GET | `/collaborators` | Collaborating artists (`featured=true`). |
| GET | `/events` | Events (`scope` = `upcoming` or `past`, `series`, pagination). |
| GET | `/events/:slug` | Single published event. |
| GET | `/media` | Gallery items (`type`, `category`, `series`, `featured=true`, pagination). |
| GET | `/biography` | Biography document. |
| GET | `/milestones` | Career milestones. |
| GET | `/press` | Press items (paginated). |
| POST | `/bookings` | Create enquiry (validated + spam protection; returns `reference`). |
| POST | `/newsletter/subscribe` | Subscribe / reactivate (idempotent for active subscribers; returns `unsubscribeToken` because email delivery is not configured). |
| POST | `/newsletter/unsubscribe` | Unsubscribe with `{ token }` (called only after explicit user confirmation in the UI). |

### Admin endpoints (`/api/admin`, `Authorization: Bearer <token>`)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/login` (rate limited), `GET /auth/me`, `PUT /auth/me` (name and/or password change) |
| Overview | `GET /overview` |
| Uploads | `POST /uploads` (`multipart/form-data`, field `file`) → `{ url, publicId, provider }` |
| Content CRUD | `GET/POST /music`, `GET/PUT/DELETE /music/:id`; same pattern for `/productions`, `/collaborators`, `/events`, `/media`, `/milestones`, `/press`, `/socials` (`DELETE` = super admin only) |
| Biography | `GET /biography`, `PUT /biography` |
| Settings | `GET /settings`, `PUT /settings/:key` (`site`, `seo`, `balconyMix`) |
| Bookings | `GET /bookings` (`status`, `search`, pagination), `GET /bookings/:id`, `PATCH /bookings/:id`, `DELETE /bookings/:id` (super admin) |
| Subscribers | `GET /subscribers/export` (CSV), `GET /subscribers`, `PATCH /subscribers/:id`, `DELETE /subscribers/:id` (super admin) |
| Accounts | `GET/POST /accounts`, `PUT/DELETE /accounts/:id` (super admin only) |

---

## Media & uploads

- Uploads accept `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/gif` up to **8 MB**; the file signature (magic bytes) is checked, not just the MIME header.
- **Cloudinary** is used when `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` are all present. Uploaded assets are delivered from Cloudinary URLs.
- **Local disk fallback** (when Cloudinary is not configured): files are stored in `server/uploads/` and served by the API at `/uploads/<name>.<ext>`. The client prefixes `/uploads/...` with the API origin. This is for development only — Render’s filesystem is ephemeral, so configure Cloudinary before launch or uploads will disappear on redeploy.
- In the admin UI, every image field (`admin/fields.tsx` → `ImageField`) accepts a direct upload or a pasted URL and shows a preview. Artwork is never AI-generated; replace placeholder atmosphere imagery with official photography when provided.

---

## Content authenticity & verification

The brief for this project was strict: **do not invent songs, certifications, achievements, stats, partnerships, events, awards, booking fees, endorsements or contact details, and never use AI-generated faces impersonating the artist.**

How that is enforced:

- Every content model carries `verificationStatus` (`verified` | `reported` | `pending`), `sourceUrl` and `verificationNote`. Public pages surface provenance through disclosure blocks and source links; the admin editor exposes the same fields for every item.
- Release metadata and artwork come from the Apple Music catalogue (artist ID 1680671266); video thumbnails come from the official YouTube channel; press, milestone and biography text is drawn from the cited publications (TshisaLIVE, Daily Sun, SNL24, EWN, Bolo, Music In Africa, National Post, SlikourOnLife, Zatunes, Afro House King, Saffarazzi, Resident Advisor, Press Portal).
- Items described in press but without fully confirmed release details are marked `reported` and labelled as awaiting confirmation rather than embellished.
- **Official artist photography** supplied for the website (December 2026) is used for the home hero, About and Bookings page headers and admin login panel (`artist-hero.jpg`), the artist introduction, About biography and gallery (`artist-portrait.jpg`) and the OG share image (`og-image.jpg`, composed from `artist-portrait-square.jpg`). Both portraits are seeded as media items tagged `press` / “Official photography” with a note that photographer credit is pending; no photographer or studio is invented.
- The remaining atmospheric backgrounds in `client/public/assets/images/` (studio, balcony, crowd, textures, about ambient, stage lights) are **original procedural brand artwork** generated by `scripts/generate-art.mjs` (layered gradients, light beams, noise, grain) — not photographs of the artist, and labelled as brand artwork in the gallery. They cover the non-portrait visuals that official photography has not yet supplied.

### Items awaiting artist confirmation

| Item | Current state |
| --- | --- |
| Public booking email (`Hitbosssa@gmail.com`) | Shown as supplied and explicitly marked in the booking page/confirmation copy as pending final confirmation, with a pointer to the booking form for the fastest response. Confirm or change it in Admin → Site settings → Site. |
| Management / agent contacts, press kit | Not published — pending artist confirmation. |
| Production credits marked `reported` (8) | Cited in press (TshisaLIVE, SNL24); release details, artwork and exact credits awaiting confirmation. |
| OMS Carnival (25 Dec 2026, Motsu Park, Tembisa) — `reported` | Official OMS Carnival Facebook posts say Hitboss SA is “locked in”, but the published lineup poster and Zikhiphani Events listing omit him. No poster attached. |
| Lekompo Fest Second Annual (29–30 Aug 2026, Tembisa) — `reported` | Official Lekompo Fest social posts promote the edition “with Hitboss SA”; the Computicket BoxOffice lineup and poster omit him. |
| Lekompo vs Bolohouse (16–17 Dec 2026) — `reported` | Computicket BoxOffice names King Monada, Hitboss and Prince Benza, but its venue field says Manyakaleng Pub and Entertainment (Pharare) while the page description and promoter listings say Kgapane Stadium (Modjadjiskloof). Both venues are shown until confirmed; the original main Computicket URL now returns 404. |
| Lekompo Mix 11 (5 Dec 2026, Polokwane Rugby Field) | Date and venue confirmed via SNL24 (Oct 2026); poster artwork shown is original brand artwork — official event poster pending. |
| 2027 provincial expansion of the Lekompo Mix series | Reported intention only; no 2027 dates/venues have been announced. The only upcoming listings at seeding (26 Dec 2026) are Hitboss Homecoming (26 Dec 2026) and The Lust Hour (31 Dec 2026). |
| Milestones (5 reported) & press items (3 reported) | Summarised from published articles / indexed excerpts with source URLs and notes; confirm wording with the artist. The Thobela FM Sepedi Music Awards milestone records Daily Sun's report that LAM lodged a complaint over the Best Lekompo Producer result. |
| Photography credits & remaining atmosphere imagery | Official artist portraits are in use, but photographer credit has not been supplied (marked “Photographer credit pending”). Studio, crowd, balcony and texture backgrounds remain procedural brand artwork; posters for Lekompo Mix 11 and Lekompo Balcony Mix 9 are still pending. |
| Social profiles | Official public profile URLs seeded (Instagram, TikTok, YouTube, Spotify, Apple Music, Audiomack, Facebook); account ownership to be confirmed by the artist. |

All of the above is editable in the admin CMS — no code changes required.

### Events provenance (seeded December 2026)

| Event | Date | Provenance |
| --- | --- | --- |
| The Lust Hour 2026 - Lekompo Edition | 31 Dec 2026 – 1 Jan 2027, Setumong Sports Ground | `verified` — Computicket page names Hitboss SA in the lineup; official poster used. |
| Hitboss Homecoming 2nd Annual Major Show Event | 26–27 Dec 2026, Senwamokgope Stadium | `verified` — Computicket BoxOffice and Computicket list the 26 Dec date, Hitboss SA as headliner, organiser komponation; some aggregators say 25 Dec. |
| All Black Affair — 5th Edition: The Final Chapter | 23 Dec 2026, Kalahari Waterfront, Nandoni Dam | `verified` — official allblackaffair.co.za artists page lists Hitboss; official artist announcement image used (no general poster sourced). |
| Best of Both Worlds | 16–17 Dec 2026, Heartfelt Arena, Pretoria | `verified` — official Howler event page lists HITBOSS in the Arena 2 (Gqom x Lekompo) lineup; official event image used. |
| Lekompo Mix 10 | 8 Aug 2026, Fountains Valley, Pretoria | `verified` — official Howler page (Lekompo Mix 10); official poster used. |
| Lekompo Balcony Mix 9 | 9 May 2026, Meropa Outdoor Arena, Polokwane | `verified` — Meropa Casino May events release via Press Portal; no official poster sourced (brand artwork shown). |
| Africa Rising Music Conference (ARMC) 2026 | 22–23 May 2026, Constitution Hill, Johannesburg | `verified` — Resident Advisor news lists Hitboss SA among confirmed speakers; no poster attached. |
| Lekompo Mix 11 x Metro FM Heatwave | 5 Dec 2026, Polokwane Rugby Field | `reported` — date/venue confirmed via SNL24; brand artwork shown. |
| OMS Carnival, Lekompo Fest Second Annual, Lekompo vs Bolohouse | Dec 2026 / Aug 2026 | `reported` — see items awaiting confirmation above. |

**Excluded after review:** “Lekompo Balcony Mix 2.0” (31 Dec 2026, Calvin Moagi Sports Complex, Maruleng; Computicket BoxOffice `ixQzy8`) is not listed as a Hitboss event because the published lineup does not include Hitboss SA despite the series-style name.

**Music catalogue notes:** `scripts/build-catalog.mjs` keeps 25 curated releases (editorial notes for the newest/notable singles, EPs and mixes, including *For The Queens* and *Lekompo Balcony Mix 2* which sit outside the artist album lookup) and auto-adds every other unique collection from the Apple Music artist lookup (82 collections) plus featured-artist song-search discovery. Duplicate re-listings (e.g. *Bao Jelasa 2.0*, *Selaleng*) collapse onto the curated entry, one unofficial-looking user rework is excluded, and generated releases get factual one-line descriptions built only from release metadata (title, artists, featured credits, type, date, track count). Re-run `node scripts/build-catalog.mjs` then `npm run sitemap` to refresh.

---

## Security, SEO, accessibility & performance

**Security**

- Helmet security headers (CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, referrer policy); Express `X-Powered-By` disabled.
- CORS restricted to an explicit origin allowlist (`CORS_ORIGINS`).
- Rate limits: API baseline 900 req / 15 min; admin login 12 **failed** attempts / 15 min; bookings 10 / hour; newsletter 25 / hour; uploads 80 / 15 min.
- Zod validation on every write endpoint; unknown fields stripped by schemas; Mongoose strict query mode; regex-escaped search; operator stripping (`$`-prefixed keys and dotted paths) in `middleware/sanitize.ts`; 1 MB JSON body limits.
- JWT (HS256) with configurable expiry, verified against the live admin record on every request; role guard `requireRole("super_admin")` on deletes, bookings/subscribers deletion and all account management.
- Spam protection on public forms: honeypot field, minimum completion time, duplicate suppression for double clicks, rate limiting, hashed IP storage for consent audit trail.
- Upload validation: MIME + magic-byte check + size cap.
- Production mode fails fast if `JWT_SECRET` or `MONGODB_URI` is missing; stack traces are only included outside production.
- `vercel.json` adds `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` and immutable caching for hashed assets.

**SEO**

- Per-page `<title>`, description, canonical link, Open Graph and Twitter tags via `components/Seo.tsx` (reuses the static tags in `index.html` instead of duplicating them; `noIndex` pages drop the canonical and set `noindex, nofollow`).
- JSON-LD structured data: `MusicGroup`, `Person` and `WebSite` site-wide; `ProfilePage` on About; `CollectionPage` on the Balcony Mix page; `MusicAlbum` + `MusicRecording` on release pages; `Event` with `Place`/`PostalAddress` on the events page.
- `client/public/sitemap.xml` (108 URLs: 8 static pages + 100 releases), `robots.txt` (disallows `/admin` and `/api/`, points at the sitemap), web manifest, favicon, OG image.
- Admin screens, the 404 page, unavailable-release views and the unsubscribe-with-token view are marked `noindex`.

**Accessibility**

- Semantic landmarks (`header`, `nav`, `main`, `section`, `footer`), one `h1` per page, skip-to-content link, visible focus styles, labelled forms with inline `role="alert"` errors, `aria-expanded` mobile menu, focus-trapped drawers/dialogs with Escape-to-close, keyboard-navigable lightbox, `prefers-reduced-motion` support (reveals become static, smooth scrolling disabled, CSS animations reduced).

**Performance**

- Route-level code splitting for all public and admin pages; manual vendor chunks (`react`, `motion`); lazy-loaded images (`loading="lazy"`, `decoding="async"`) with width/height hints; click-to-play YouTube facade (no iframe until played); font subsets via `@fontsource`; hero image preload; static asset caching headers.

---

## Deployment

Recommended topology: **MongoDB Atlas** (database) + **Render** (API web service) + **Vercel** (static front end).

### 1. MongoDB Atlas

1. Create a free/shared cluster and a database user.
2. Network access: allow Render’s outbound IPs (or `0.0.0.0/0` for simplicity on hobby tiers).
3. Copy the SRV connection string, e.g. `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/hitbosssa?retryWrites=true&w=majority`.

### 2. Seed Atlas from your machine

In `server/.env` set `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (strong), then:

```bash
npm run seed -- --fresh
```

This creates the 242 content records and the first super admin. (The production server does not auto-seed.)

### 3. Render — API

- New **Web Service** from the repository, root directory `server`.
- Build command: `npm install && npm run build` — Start command: `npm start` — Health check path: `/api/health`.
- Environment variables:

```text
NODE_ENV=production
MONGODB_URI=mongodb+srv://…
JWT_SECRET=<48-byte hex>
JWT_EXPIRES_IN=8h
CORS_ORIGINS=https://your-site.vercel.app
SITE_URL=https://your-site.vercel.app
CLOUDINARY_CLOUD_NAME=…
CLOUDINARY_API_KEY=…
CLOUDINARY_API_SECRET=…
CLOUDINARY_FOLDER=hitboss-sa
```

Uploads need **persistent** storage: configure Cloudinary (recommended) — without it Render discards local files on every deploy/restart.

### 4. Vercel — client

- New **Project** from the repository, root directory `client` (framework preset: Vite).
- Build command `npm run build`, output directory `dist`.
- Environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com` (no trailing slash).
- `client/vercel.json` already provides SPA rewrites (deep links like `/music/di-festive` work on refresh) and security/cache headers.
- Add the Vercel production domain (and preview domains if you want them to call the API) to `CORS_ORIGINS` on Render, then redeploy.

### 5. Post-deploy checklist

1. Sign in at `https://your-site/admin/login` and change the seeded admin password if needed (Profile).
2. Admin → **Site settings → SEO & sharing**: set **Site URL** to the production origin (canonical/OG URLs fall back to the browser origin while it is blank).
3. Regenerate the sitemap with your domain and update `robots.txt`:

   ```bash
   SITE_URL=https://your-domain.co.za npm run sitemap
   ```

   Edit the `Sitemap:` line in `client/public/robots.txt` to the same domain, then redeploy the client. Re-run the generator whenever you add releases in the CMS (the sitemap is generated from the seeded catalogue, not live from the database).
4. Configure Cloudinary on Render and upload an image in the CMS to confirm uploads persist.
5. Connect an email provider (not included — see limitations) and confirm the booking email address with the artist.
6. Replace the remaining procedural atmosphere images where official photography becomes available, add photographer credits, and confirm all `reported` / pending items in Admin.

---

## Scripts

| Command | Location | What it does |
| --- | --- | --- |
| `npm run dev` | root | API (`tsx watch`) + Vite dev server concurrently. |
| `npm run dev:server` / `dev:client` | root | Run one side only. |
| `npm run build` | root | `client` type-check + Vite build, then `server` TypeScript build to `server/dist`. |
| `npm run seed` | root | `server` seed (`-- --fresh` to wipe + reseed). |
| `npm run sitemap` | root | Regenerate `client/public/sitemap.xml` (honours `SITE_URL`). |
| `npm start` | root | Start the compiled API (`node server/dist/index.js` from `server/`). |
| `npm --prefix client run typecheck` | root | TypeScript check without emitting. |
| `npm --prefix client run preview` | root | Serve the production client build locally (proxies `/api` + `/uploads` to `:5000`). |
| `node scripts/build-catalog.mjs` | root | Research pipeline: pulls release metadata/artwork from the Apple iTunes Lookup/Search APIs (artist 1680671266 + featured credits) and YouTube thumbnails, writes `server/src/seed/catalog.generated.ts` and asset folders. Needs network access; review output before reseeding. |
| `node scripts/generate-art.mjs` | root | Deterministically renders the procedural atmosphere source art (PNG output) for the brand backgrounds. It does not generate the official artist photographs or the composed OG share image. |

---

## Verification & known limitations

### What was verified

- `client`: `npm run typecheck` and `npm run build` pass; `server`: `tsc` build passes and the compiled `dist/index.js` boots and serves `/api/health`, `/api/home`, `/api/music`, auth-guarded admin routes (401 without token) with security headers present.
- Headless-Chrome automated QA (desktop 1440×900 and mobile 390×844) against the dev server and the production preview build:
  - public smoke: 14 routes, 0 console errors, 0 failed image requests, no horizontal overflow, single `h1`, correct canonical/robots handling (including `noindex` on 404 and unsubscribe-with-token views);
  - public forms: newsletter validation, subscribe, duplicate handling, explicit-confirm unsubscribe; booking validation, category pre-selection, honeypot hidden, successful submission with reference, duplicate suppression, honeypot silently discarded and not stored;
  - admin flows: auth gate, empty/wrong-password errors, sign-in, overview metrics, all resource list pages, music drawer + Escape, social-link create/validate/edit/dirty-discard/delete, media image upload + preview + delete, booking status/notes + tab filter + URL sync, subscribers filter/toggle/delete/CSV export, biography editor dirty state, settings tabs + per-tab drafts + Reset + validation, admin account creation + self-protection + delete, profile validation/name change, editor role restrictions (nav hidden, forbidden route, no delete buttons, API-level guards), mobile admin drawer + full-width drawer, sign-out redirect;
  - mobile public smoke: 11 routes load with zero overflow, all images load after scroll, mobile menu opens/navigates/closes, booking empty-submit validation.
- Not covered by any committed automated test suite — the QA above was run with ad-hoc browser scripts during development.

### Not configured / limitations (honest notes)

- **Email delivery is not configured.** Booking enquiries and newsletter subscriptions are stored in MongoDB and shown in the admin CMS, but no notification emails or confirmation/unsubscribe emails are sent. Because of this, the subscribe response returns the `unsubscribeToken` to the browser so the flow is usable immediately (the success panel shows a “Manage or cancel this subscription” link, and the admin Subscribers page displays a notice). Wire a transactional email provider before launch.
- **No analytics/tracking.** Overview “analytics” are database counts only (new enquiries, subscribers, published releases, upcoming events). No Google Analytics or third-party pixels are included.
- **Local uploads are development-only.** Without Cloudinary, files live in `server/uploads/` and are lost on redeploy on ephemeral hosts.
- **In-memory demo database resets on restart** (development mode with blank `MONGODB_URI`).
- **Sitemap/robots placeholder domain.** `client/public/sitemap.xml` and the `Sitemap:` line in `client/public/robots.txt` use `https://hitboss-sa.example` until you run the generator with `SITE_URL` and edit `robots.txt`. Admin-added releases are not added to the sitemap automatically.
- **Remaining imagery placeholders.** Official artist portraits now drive the home hero, artist introduction, About biography, Bookings header, login panel, gallery and OG share image. The other background images in `client/public/assets/images/` (stage lights, studio, balcony, crowd, textures, About ambient) are original procedural brand artwork, not official photography; photographer credits, event/press photos and the Lekompo Mix 11 poster are still pending from the artist.
- **Content awaiting confirmation** — see [Items awaiting artist confirmation](#items-awaiting-artist-confirmation).
- **npm install-scripts warnings.** npm 11 flags the postinstall scripts of `esbuild` and `mongodb-memory-server` as not allow-listed; both worked at runtime in this environment (Vite build and in-memory MongoDB ran normally). Approve them with `npm install-scripts approve` in your environment if your npm policy blocks them.
- `server/uploads/` and any `.log` / `.pid` files are development artifacts and git-ignored.

---

## Credits

- **Artist:** Hitboss SA — Clarence Mangena
- **Website & CMS:** Developed by **CM Software Solutions**
- **Content sources:** Apple Music catalogue (artist ID 1680671266 + featured-credit song search), official YouTube channel, Music In Africa, TshisaLIVE, Daily Sun, SNL24, EWN, Bolo, National Post, SlikourOnLife, Zatunes, Afro House King, Saffarazzi, Resident Advisor, Press Portal, and official event/ticketing pages (Computicket, BoxOffice, Howler, allblackaffair.co.za) - each item's `sourceUrl` and `verificationNote` are stored alongside the content and visible in the CMS.
- **Official photography:** Two promotional portraits supplied for the official website (December 2026), used across the public pages, gallery and OG share image. Photographer credit pending.
- **Third-party open-source:** React, Vite, React Router, Framer Motion, Lucide, Express, Mongoose, Zod, Helmet, bcryptjs, jsonwebtoken, Multer, Cloudinary SDK, `@fontsource` (Anton, Space Grotesk, Instrument Serif).
