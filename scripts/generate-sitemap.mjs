/**
 * Generates client/public/sitemap.xml from the static routes and the curated
 * release catalogue (server/src/seed/catalog.generated.ts).
 *
 * Usage:  npm run sitemap            (from the repository root)
 *         SITE_URL=https://your-domain.co.za npm run sitemap
 *
 * Update robots.txt to match the same production domain.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteUrl = (process.env.SITE_URL || "https://hitboss-sa.example").replace(/\/+$/, "");

const catalogPath = path.join(root, "server", "src", "seed", "catalog.generated.ts");
const catalog = fs.readFileSync(catalogPath, "utf8");
const releaseSlugs = [...catalog.matchAll(/"slug":\s*"([^"]+)"/g)].map((m) => m[1]);

const staticPages = [
  ["/", "1.0", "weekly"],
  ["/music", "0.9", "weekly"],
  ["/book", "0.9", "monthly"],
  ["/lekompo-balcony-mix", "0.8", "weekly"],
  ["/about", "0.8", "monthly"],
  ["/productions", "0.8", "monthly"],
  ["/events", "0.8", "weekly"],
  ["/media", "0.7", "weekly"],
];

const today = new Date().toISOString().slice(0, 10);

const toEntry = (loc, changefreq, priority) =>
  [
    "  <url>",
    `    <loc>${siteUrl}${loc}</loc>`,
    `    <lastmod>${today}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    "  </url>",
  ].join("\n");

const entries = [
  ...staticPages.map(([loc, priority, freq]) => toEntry(loc, freq, priority)),
  ...releaseSlugs.map((slug) => toEntry(`/music/${slug}`, "monthly", "0.6")),
];

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
  ...entries,
  "</urlset>",
  "",
].join("\n");

const outPath = path.join(root, "client", "public", "sitemap.xml");
fs.writeFileSync(outPath, xml, "utf8");
console.log(`sitemap.xml written: ${entries.length} URLs for ${siteUrl}`);
