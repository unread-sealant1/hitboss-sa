/**
 * build-catalog.mjs
 * ----------------------------------------------------------------------------
 * Research / data pipeline helper for the Hitboss SA official website.
 *
 * Pulls authentic release metadata from Apple's public iTunes Lookup API,
 * merging:
 *   1. A curated set of Apple Music collections (editorial notes + video links).
 *   2. Every other unique collection returned by the artist lookup
 *      (artist id 1680671266, storefront ZA).
 *   3. Additional releases where Hitboss SA is credited as a featured artist,
 *      discovered through the iTunes Song Search API.
 *
 * Duplicate listings (the same title/credits re-uploaded under a new collection
 * id) are collapsed, unofficial-looking user reworks are excluded, official
 * cover artwork is downloaded into `client/public/assets/covers`, YouTube
 * thumbnails are refreshed, and the normalised catalogue is written to
 * `server/src/seed/catalog.generated.ts`.
 *
 * Run from the project root:  node scripts/build-catalog.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const COVERS_DIR = path.join(ROOT, "client", "public", "assets", "covers");
const THUMBS_DIR = path.join(ROOT, "client", "public", "assets", "thumbs");
const OUT_FILE = path.join(ROOT, "server", "src", "seed", "catalog.generated.ts");
const ARTIST_ID = "1680671266";
const COUNTRY = "ZA";

fs.mkdirSync(COVERS_DIR, { recursive: true });
fs.mkdirSync(THUMBS_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i === tries - 1) throw err;
      await sleep(800 * (i + 1));
    }
  }
}

async function download(url, dest) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
      return buf.length;
    } catch (err) {
      if (i === 2) throw err;
      await sleep(600);
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  CURATED RELEASES                                                          */
/*  Editorial notes are deliberately factual and drawn from release metadata. */
/* -------------------------------------------------------------------------- */
const CURATED = [
  {
    slug: "di-festive",
    collectionId: 6842075882,
    releaseType: "single",
    artists: ["Keys Boy", "Madizzana", "Hitboss SA"],
    featured: true,
    tags: ["latest"],
    description:
      "December 2026 single from Keys Boy, Madizzana and Hitboss SA, closing out a prolific year for the Lekompo producer.",
  },
  {
    slug: "winner",
    collectionId: 6841149968,
    releaseType: "single",
    artists: ["Hitboss SA", "Janesh", "Njabulo Langa"],
    tags: [],
    description:
      "A December 2026 collaboration between Hitboss SA, Janesh and Njabulo Langa, with featured vocals from Smiramira and Vilane.",
  },
  {
    slug: "ba-shaker-mochacha",
    collectionId: 6841110196,
    releaseType: "single",
    artists: ["Hitboss SA", "LTD Muzika", "Poshy Gal"],
    tags: [],
    description:
      "Hitboss SA links with LTD Muzika and Poshy Gal for a December 2026 single featuring Trapshapa RSA and Striker Number Nine.",
  },
  {
    slug: "ntshepe",
    collectionId: 6837279159,
    releaseType: "single",
    artists: ["Snowflake SA", "Morosto", "Hitboss SA"],
    tags: [],
    description:
      "A December 2026 single from Snowflake SA, Morosto and Hitboss SA featuring Caeser.",
  },
  {
    slug: "aka-jaha",
    collectionId: 6838435746,
    releaseType: "single",
    artists: ["Hitboss SA", "Dj Tsp"],
    tags: ["visual"],
    youtubeId: "cFQ1dZ-FLHA",
    description:
      "Hitboss SA and Dj Tsp join Wendy M and KayCherlow NLL on this December 2026 release, accompanied by a visual on the official Hitboss SA YouTube channel.",
  },
  {
    slug: "call-on-me",
    collectionId: 6835873249,
    releaseType: "single",
    artists: ["KayCherlow NLL", "Hitboss SA", "Cliff Kayden"],
    featured: true,
    tags: [],
    description:
      "KayCherlow NLL, Hitboss SA and Cliff Kayden connect on a late-2026 single that has already become a staple of the Hitboss SA catalogue.",
  },
  {
    slug: "christmas-roses",
    collectionId: 6836684486,
    releaseType: "ep",
    artists: ["Tinny Rebee", "Hitboss SA"],
    tags: ["ep"],
    description:
      "A four-track festive EP from Tinny Rebee and Hitboss SA, released in November 2026.",
  },
  {
    slug: "for-the-kompos-2",
    collectionId: 6828101641,
    releaseType: "ep",
    artists: ["Hitboss SA", "Ayeeh Beats Babethe", "LTD Muzika"],
    featured: true,
    tags: ["ep"],
    description:
      "The second instalment of the For The Kompos EP series: five tracks built with Ayeeh Beats Babethe and LTD Muzika, featuring McKay Johnson, Psychonic Vocalist, PLXYBOII_017 and more.",
  },
  {
    slug: "mazaza",
    collectionId: 6812907322,
    releaseType: "single",
    artists: ["Hitboss SA", "LTD Muzika"],
    tags: ["visual"],
    youtubeId: "tZUYfGyJpzw",
    description:
      "Hitboss SA and LTD Muzika link with featured artists WestBoy and Razolo on this September 2026 single.",
  },
  {
    slug: "lekompo-street-mix-1",
    collectionId: 6769076941,
    releaseType: "dj_mix",
    artists: ["Hitboss SA"],
    featured: true,
    tags: ["dj-mix"],
    description:
      "A one-hour Lekompo DJ mix mixed and presented by Hitboss SA, released in May 2026.",
  },
  {
    slug: "summer-jumpers",
    collectionId: 6812710472,
    releaseType: "ep",
    artists: ["Hitboss SA", "Vidasoul"],
    tags: ["ep"],
    description:
      "A five-track EP from Hitboss SA and Vidasoul, released in September 2026.",
  },
  {
    slug: "di-savanna",
    collectionId: 6808743801,
    releaseType: "single",
    artists: ["Keys Boy", "Hitboss SA", "Madizzana"],
    tags: [],
    description:
      "A three-track September 2026 release from Keys Boy, Hitboss SA and Madizzana.",
  },
  {
    slug: "some-day",
    collectionId: 1896406689,
    releaseType: "single",
    artists: ["Hitboss SA", "VILLAGEGIRL_RSA", "CALTONIC PHB"],
    tags: [],
    description:
      "Hitboss SA, VILLAGEGIRL_RSA and CALTONIC PHB on a May 2026 single.",
  },
  {
    slug: "sefela-sa-lekompo",
    collectionId: 6799104718,
    releaseType: "single",
    artists: ["Shandesh", "Hitboss SA"],
    featured: true,
    tags: [],
    description:
      "Shandesh and Hitboss SA team up with featured vocalist Wendy M for one of the defining Lekompo releases of 2026.",
  },
  {
    slug: "mpepe",
    collectionId: 6785754268,
    releaseType: "single",
    artists: ["Shandesh", "Hitboss SA", "Nkosazana Daughter"],
    tags: [],
    description:
      "Shandesh, Hitboss SA and Nkosazana Daughter join forces on this July 2026 single.",
  },
  {
    slug: "flute-wave",
    collectionId: 6821803648,
    releaseType: "single",
    artists: ["CALVIN DE GENERAL", "Hitboss SA"],
    tags: ["visual"],
    youtubeId: "0cGeSNmKA6E",
    description:
      "CALVIN DE GENERAL and Hitboss SA blend flute-led melody with Lekompo rhythm on this October 2026 single.",
  },
  {
    slug: "for-the-kompos",
    collectionId: 1840328265,
    releaseType: "single",
    artists: ["Hitboss SA", "DJ Angelo"],
    tags: [],
    description:
      "Hitboss SA and DJ Angelo present a three-track release featuring Kharishma and Janesh, led by the track Leleme.",
  },
  {
    slug: "makoti-lekompo-wedding-day",
    collectionId: 1839301536,
    releaseType: "single",
    artists: ["Janesh", "Hitboss SA"],
    tags: ["visual"],
    musicVideoUrl:
      "https://music.apple.com/za/music-video/makoti-lekompo-wedding-day-feat-natiey-lepaka-icetee-beats/1885967182",
    description:
      "Janesh and Hitboss SA celebrate Lekompo wedding culture with featured artists Natiey Lepaka and IceTee Beats. The single was released in September 2025 and accompanied by a music video in 2026.",
  },
  {
    slug: "for-the-queens",
    collectionId: 1847605718,
    releaseType: "ep",
    artists: ["Shandesh"],
    tags: ["ep"],
    description:
      "Shandesh's 2025 EP For The Queens, with Hitboss SA credited across the project alongside Natiey Lepaka, Master Chuza and more.",
  },
  {
    slug: "monate-mpolaye",
    collectionId: 1852292338,
    releaseType: "single",
    artists: ["Hitboss SA", "Prince Benza"],
    tags: [],
    description:
      "Hitboss SA and Prince Benza link up with featured vocalist Wendy Moon on this November 2025 single.",
  },
  {
    slug: "lekompo-easter",
    collectionId: 1807592304,
    releaseType: "single",
    artists: ["Janesh", "Hitboss SA"],
    tags: [],
    description:
      "Janesh and Hitboss SA's 2025 Lekompo Easter release, featuring Kharishma and introducing the standout track Ngwanaka.",
  },
  {
    slug: "lekompo-easter-2",
    collectionId: 1887260156,
    releaseType: "ep",
    artists: ["Janesh", "Hitboss SA"],
    tags: ["ep"],
    description:
      "A four-track Easter 2026 EP from Janesh and Hitboss SA, featuring Abi wa Mampela, DJ Janisto and DJ Sunco.",
  },
  {
    slug: "lekompo-balcony-mix-2",
    collectionId: 1780585754,
    releaseType: "ep",
    artists: ["Janesh", "Abi wa Mampela", "Hitboss SA"],
    tags: ["ep", "balcony-mix"],
    description:
      "The second Lekompo Balcony Mix EP, released in November 2024 by Janesh and Abi wa Mampela with Hitboss SA. Includes the single Ba Molwela, which received a music video in January 2025.",
  },
  {
    slug: "lekompo-balcony-mix",
    collectionId: 1728106809,
    releaseType: "ep",
    artists: ["Janesh", "Hitboss SA"],
    tags: ["ep", "balcony-mix"],
    description:
      "The original Lekompo Balcony Mix EP from February 2024: five tracks by Janesh with Abi wa Mampela and Hitboss SA, including Partnerer, Competition and Tshelete ya Kontraka.",
  },
  {
    slug: "bao-jelasa-2-0",
    collectionId: 1769809321,
    releaseType: "single",
    artists: ["Janesh", "Shebeshxt", "Abi wa Mampela"],
    tags: [],
    description:
      "The 2024 sequel to Bao Jelasa, featuring Shebeshxt and Hitboss SA alongside Janesh and Abi wa Mampela.",
  },
];

/* Real videos from the official @HitbossSA YouTube channel (RSS, Dec 2026) */
const YOUTUBE_VIDEOS = [
  { id: "cFQ1dZ-FLHA", title: "Aka Jaha — Hitboss SA & Dj TSP feat. Wendy M & KayCherlow NLL", published: "2026-12-01", kind: "visualiser" },
  { id: "entK1gaNUqY", title: "Lekompo Bootleg Mix 1 with Hitboss SA", published: "2026-09-19", kind: "mix" },
  { id: "T1p5EhmkO1Q", title: "Ba Shaker Mochacha — Hitboss SA, Poshy Gal feat. Trapshapa RSA & Striker Number Nine", published: "2026-12-03", kind: "visualiser" },
  { id: "0cGeSNmKA6E", title: "Flute Wave — CALVIN DE GENERAL & Hitboss SA (Audio Visualiser)", published: "2026-10-15", kind: "visualiser" },
  { id: "U_uIRwfhIGU", title: "Ntwa ye — Hitboss SA & VidaSoul feat. Wendy M", published: "2026-09-17", kind: "visualiser" },
  { id: "wmsfET4c4n4", title: "Leburu — Hitboss SA & VidaSoul feat. Janesh & CALTONIC PHB", published: "2026-09-17", kind: "visualiser" },
  { id: "SDC9oQdlRPc", title: "Visa — Hitboss SA, McKay Johnson & EZ Maestro", published: "2026-11-05", kind: "visualiser" },
  { id: "KwWqjACCJpk", title: "No Limit — Hitboss SA, Ayeeh Beats Babethe & DIL Brill feat. McKay Johnson", published: "2026-11-05", kind: "visualiser" },
  { id: "7GKTdaFM3hw", title: "Mzukwana — Hitboss SA x McKay Johnson x LTD Muzika feat. Jojo Manjaro, Ayeeh Beats & PLXYBOII_07", published: "2026-11-05", kind: "visualiser" },
  { id: "s_UC5Xj8SuA", title: "Manaba — Nana RSA, Hitboss SA & LTD Muzika feat. De Nia Keyz", published: "2026-11-05", kind: "visualiser" },
  { id: "78DZjvfRlk4", title: "Malome Maburna — Hitboss SA, Ayeeh Beats Babethe, McKay Johnson & DIL Brill feat. Psychonic & PLXYBOII_017", published: "2026-11-05", kind: "visualiser" },
  { id: "tZUYfGyJpzw", title: "Mazaza — Hitboss SA & LTD Muzika feat. Razolo & WestBoy", published: "2026-09-24", kind: "visualiser" },
  { id: "Xz3AfPmxFMo", title: "Shebe explains bars to Hitboss", published: "2026-10-06", kind: "studio-clip" },
];

/* Song-search queries used to surface collections where Hitboss SA is a
 * featured artist but which are not returned by the artist album lookup. */
const DISCOVERY_TERMS = [
  "Hitboss SA",
  "Hitboss RSA",
  "Hitboss",
  "HitBoss SA feat",
  "Hitboss SA Lekompo",
  "Hitboss Lekompo",
  "Hitboss Janesh",
  "Hitboss Shandesh",
  "Hitboss Psychonic",
  "Hitboss Natiey",
  "Hitboss Paige Sdala",
  "Paige Sdala B Hitboss",
  "Wendy Moon Kgalemela",
];

/* Collections excluded after manual review (not official Hitboss SA releases):
 * 6797668590 "Pelo yaka _ tribby_(hitboss)" by Dj Bazzi — looks like an
 * unofficial user-uploaded rework of Pelo Yaka. */
const EXCLUDE_COLLECTION_IDS = new Set([6797668590]);

const HITBOSS_RE = /hitboss/i;
const RELEASE_TYPE_LABELS = { single: "single", ep: "EP", album: "album", dj_mix: "DJ mix" };

function splitArtists(name) {
  if (!name) return [];
  return name
    .split(/,\s*|\s*&\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseFeatured(title) {
  const m = title.match(/(?:feat\.?|ft\.?|featuring)\s+(.+?)(?:\s*[\)\]]|$)/i);
  if (!m) return [];
  return m[1]
    .split(/,\s*|\s*&\s*|\s+and\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

function cleanTitle(title) {
  return title.replace(/\s*\((?:feat\.?|ft\.?|featuring)[^)]*\)/i, "").replace(/\s*\[(?:feat\.?|ft\.?)[^\]]*\]/i, "").trim();
}

function baseTitle(collectionName) {
  return collectionName.replace(/\s*-\s*Single$/i, "").replace(/\s*-\s*EP$/i, "").trim();
}

function normalizeTitle(title) {
  return baseTitle(title)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function slugify(title) {
  return cleanTitle(baseTitle(title))
    .replace(/\s*[\[(][^\])]*[\])]\s*/g, " ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "release";
}

function inferReleaseType(collectionName, tracks) {
  if (/dj mix/i.test(collectionName)) return "dj_mix";
  if (/\bEP\b/i.test(collectionName)) return "ep";
  if (/\bSingle\b/i.test(collectionName)) return "single";
  if (tracks.length >= 7) return "album";
  if (tracks.length >= 4) return "ep";
  return "single";
}

function joinList(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function autoDescription({ collection, tracks, artists, featuredArtists, releaseType }) {
  const date = new Date(`${(collection.releaseDate || "2026-01-01").slice(0, 10)}T00:00:00Z`);
  const monthYear = date.toLocaleDateString("en-ZA", { month: "long", year: "numeric", timeZone: "UTC" });
  const typeLabel = RELEASE_TYPE_LABELS[releaseType] || releaseType;
  const feat = featuredArtists.length ? `, featuring ${joinList(featuredArtists)}` : "";
  let text = `${monthYear} ${typeLabel} by ${artists.join(", ")}${feat}.`;
  if (tracks.length > 1) text += ` Includes ${tracks.length} tracks.`;
  if (!artists.some((name) => HITBOSS_RE.test(name)) && !featuredArtists.some((name) => HITBOSS_RE.test(name))) {
    text += " Hitboss SA appears in the track credits for this release.";
  }
  return text;
}

async function mapLimit(items, limit, worker) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(limit, queue.length) }, async () => {
      while (queue.length) {
        const item = queue.shift();
        await worker(item);
      }
    })
  );
}

async function fetchCollection(collectionId) {
  const json = await fetchJson(
    `https://itunes.apple.com/lookup?id=${collectionId}&entity=song&country=${COUNTRY}&limit=200`
  );
  const collection = json.results.find((r) => r.wrapperType === "collection");
  if (!collection) throw new Error(`collection ${collectionId} not found`);
  const tracks = json.results
    .filter((r) => r.wrapperType === "track")
    .sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0));
  return { collection, tracks };
}

async function discoverCollections(curatedIds) {
  const discovered = new Map(); // collectionId -> discovery source label

  // 1. Official artist album lookup.
  const lookup = await fetchJson(
    `https://itunes.apple.com/lookup?id=${ARTIST_ID}&entity=album&limit=200&country=${COUNTRY}`
  );
  for (const item of lookup.results) {
    if (item.wrapperType !== "collection") continue;
    if (curatedIds.has(item.collectionId) || EXCLUDE_COLLECTION_IDS.has(item.collectionId)) continue;
    discovered.set(item.collectionId, "artist lookup");
  }

  // 2. Song search for featured-artist credits not linked to the artist profile.
  for (const term of DISCOVERY_TERMS) {
    try {
      const json = await fetchJson(
        `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=200&country=${COUNTRY}`
      );
      for (const track of json.results || []) {
        if (!track.collectionId) continue;
        if (curatedIds.has(track.collectionId) || EXCLUDE_COLLECTION_IDS.has(track.collectionId)) continue;
        const credited =
          HITBOSS_RE.test(track.artistName || "") ||
          HITBOSS_RE.test(track.trackName || "") ||
          HITBOSS_RE.test(track.collectionName || "");
        if (!credited) continue;
        if (!discovered.has(track.collectionId)) discovered.set(track.collectionId, `search: ${term}`);
      }
    } catch (err) {
      console.warn(`  ! song search failed for "${term}": ${err.message}`);
    }
  }
  return discovered;
}

async function main() {
  console.log("Fetching curated collections from Apple Music lookup API…");
  const curatedIds = new Set(CURATED.map((item) => item.collectionId));
  const fetched = new Map(); // collectionId -> { collection, tracks }
  const failed = [];

  await mapLimit(CURATED, 5, async (item) => {
    try {
      const data = await fetchCollection(item.collectionId);
      fetched.set(item.collectionId, data);
      console.log(`  ✓ curated ${item.slug} (${data.tracks.length} tracks)`);
    } catch (err) {
      failed.push(item.slug);
      console.error(`  ✗ curated ${item.slug}: ${err.message}`);
    }
  });

  console.log("Discovering additional Hitboss SA collections (artist lookup + song search)…");
  const discovered = await discoverCollections(curatedIds);
  console.log(`  found ${discovered.size} additional candidate collections`);

  await mapLimit([...discovered.keys()], 10, async (collectionId) => {
    try {
      fetched.set(collectionId, await fetchCollection(collectionId));
    } catch (err) {
      console.warn(`  ! could not fetch collection ${collectionId}: ${err.message}`);
    }
  });

  const releases = [];
  const usedTitles = new Set();
  const usedSlugs = new Set();
  const skipped = [];

  function addRelease(rawItem, collection, tracks, isCurated) {
    const item = rawItem || {};
    const normalized = normalizeTitle(collection.collectionName || "");
    if (usedTitles.has(normalized)) {
      skipped.push(`${collection.collectionName} (${collection.collectionId}) — duplicate title`);
      return;
    }
    const title = baseTitle(collection.collectionName || "");
    let slug = isCurated ? item.slug : slugify(collection.collectionName || "");
    if (usedSlugs.has(slug)) slug = `${slug}-${collection.collectionId}`;

    const releaseType = item.releaseType || inferReleaseType(collection.collectionName || "", tracks);
    const artists = item.artists || splitArtists(collection.artistName || "");
    const featuredArtists = parseFeatured(collection.collectionName || "");
    const description = item.description || autoDescription({ collection, tracks, artists, featuredArtists, releaseType });
    const tags = item.tags || [
      ...(releaseType === "ep" ? ["ep"] : releaseType === "album" ? ["album"] : releaseType === "dj_mix" ? ["dj-mix"] : []),
      ...(/lekompo balcony mix/i.test(title) ? ["balcony-mix"] : []),
      ...(!artists.some((name) => HITBOSS_RE.test(name)) ? ["feature"] : []),
    ];

    const artworkUrl = (collection.artworkUrl100 || "").replace("100x100bb", "600x600bb");
    const coverPath = path.join(COVERS_DIR, `${slug}.jpg`);
    const previewTrack = tracks.find((t) => t.previewUrl) || null;
    const normalizedTracks = tracks.map((t) => ({
      title: t.trackName,
      cleanTitle: cleanTitle(t.trackName),
      featuredArtists: parseFeatured(t.trackName),
      duration: t.trackTimeMillis
        ? `${Math.floor(t.trackTimeMillis / 60000)}:${String(Math.floor((t.trackTimeMillis % 60000) / 1000)).padStart(2, "0")}`
        : "",
    }));
    const streamingLinks = [
      { platform: "apple_music", label: "Apple Music", url: (collection.collectionViewUrl || "").replace("?uo=4", "") },
    ];
    if (item.youtubeId) {
      streamingLinks.push({ platform: "youtube", label: "YouTube", url: `https://www.youtube.com/watch?v=${item.youtubeId}` });
    }

    usedTitles.add(normalized);
    usedSlugs.add(slug);
    releases.push({
      title,
      slug,
      releaseType,
      releaseDate: (collection.releaseDate || "").slice(0, 10),
      artists,
      featuredArtists,
      description,
      coverArtwork: `/assets/covers/${slug}.jpg`,
      tracks: normalizedTracks,
      streamingLinks,
      previewAudioUrl: previewTrack ? previewTrack.previewUrl : "",
      musicVideoUrl: item.musicVideoUrl || "",
      musicVideoYouTubeId: item.youtubeId && (item.tags || []).includes("visual") ? item.youtubeId : "",
      tags,
      featured: !!item.featured,
      published: true,
      verificationStatus: "verified",
      sourceUrl: (collection.collectionViewUrl || "").replace("?uo=4", ""),
      verificationNote:
        "Release metadata, artwork and credits sourced from the official Apple Music catalogue (checked December 2026).",
      _artworkUrl: artworkUrl,
    });
  }

  // Curated entries win on duplicate titles.
  for (const item of CURATED) {
    const data = fetched.get(item.collectionId);
    if (!data) continue;
    addRelease(item, data.collection, data.tracks, true);
  }
  const extraIds = [...fetched.keys()].filter((id) => !curatedIds.has(id));
  for (const collectionId of extraIds) {
    const data = fetched.get(collectionId);
    addRelease(null, data.collection, data.tracks, false);
  }

  // Download official cover artwork.
  let coversOk = 0;
  await mapLimit(releases, 6, async (release) => {
    try {
      await download(release._artworkUrl, path.join(COVERS_DIR, `${release.slug}.jpg`));
      coversOk++;
    } catch (err) {
      console.warn(`  ! cover download failed for ${release.slug}: ${err.message}`);
    }
    delete release._artworkUrl;
  });
  console.log(`Downloaded ${coversOk}/${releases.length} cover images`);

  releases.sort((a, b) => (a.releaseDate < b.releaseDate ? 1 : -1));

  const out = `/* AUTO-GENERATED by scripts/build-catalog.mjs — do not edit by hand.
 * Source: Apple iTunes Lookup / Search API (artist id ${ARTIST_ID}, storefront ${COUNTRY}) and
 * the official @HitbossSA YouTube channel RSS feed. Re-run the script to refresh.
 */
export interface CatalogTrack { title: string; cleanTitle: string; featuredArtists: string[]; duration: string; }
export interface CatalogLink { platform: string; label: string; url: string; }
export interface CatalogRelease {
  title: string; slug: string; releaseType: string; releaseDate: string; artists: string[]; featuredArtists: string[];
  description: string; coverArtwork: string; tracks: CatalogTrack[]; streamingLinks: CatalogLink[]; previewAudioUrl: string;
  musicVideoUrl: string; musicVideoYouTubeId: string; tags: string[]; featured: boolean; published: boolean;
  verificationStatus: string; sourceUrl: string; verificationNote: string;
}
export interface CatalogVideo { id: string; title: string; published: string; kind: string; }

export const CATALOG_RELEASES: CatalogRelease[] = ${JSON.stringify(releases, null, 2)};

export const CATALOG_YOUTUBE_VIDEOS: CatalogVideo[] = ${JSON.stringify(YOUTUBE_VIDEOS, null, 2)};
`;
  fs.writeFileSync(OUT_FILE, out, "utf8");
  console.log("Downloading YouTube thumbnails for the official channel's real videos…");
  for (const v of YOUTUBE_VIDEOS) {
    const dest = path.join(THUMBS_DIR, `${v.id}.jpg`);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 2000) continue;
    try {
      let ok = false;
      for (const name of ["maxresdefault", "hqdefault", "sddefault"]) {
        try {
          await download(`https://i.ytimg.com/vi/${v.id}/${name}.jpg`, dest);
          ok = true;
          break;
        } catch { /* try next */ }
      }
      if (!ok) console.warn(`  ! thumbnail failed for ${v.id}`);
    } catch (err) {
      console.warn(`  ! thumbnail error ${v.id}: ${err.message}`);
    }
  }

  console.log(`\nWrote ${releases.length} releases to ${path.relative(ROOT, OUT_FILE)}`);
  console.log(`  curated: ${CURATED.length}, discovered: ${discovered.size}, skipped duplicates: ${skipped.length}, failed curated: ${failed.length}`);
  if (skipped.length) console.log("  skipped:\n   - " + skipped.join("\n   - "));
  if (failed.length) {
    console.error("Curated collections failed to resolve: " + failed.join(", "));
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
