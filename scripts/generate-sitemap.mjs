import { writeFile } from "node:fs/promises";
import { partCatalog } from "../data/catalog.ts";
import { absoluteUrl, categoryPath, partPath, seoCategories } from "../data/seo.ts";

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const entries = [
  { loc: absoluteUrl("/"), priority: "1.0" },
  { loc: absoluteUrl("/guide"), priority: "0.9" },
  { loc: absoluteUrl("/debug"), priority: "0.8" },
  ...seoCategories.map((category) => ({
    loc: absoluteUrl(categoryPath(category.slug)),
    priority: "0.85",
  })),
  ...partCatalog.map((part) => ({
    loc: absoluteUrl(partPath(part.slug)),
    priority: "0.7",
  })),
  { loc: absoluteUrl("/policy"), priority: "0.3" },
];

const seen = new Set();
const uniqueEntries = entries.filter(({ loc }) => {
  if (seen.has(loc)) return false;
  seen.add(loc);
  return true;
});

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...uniqueEntries.map(
    ({ loc, priority }) => `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <priority>${priority}</priority>\n  </url>`,
  ),
  "</urlset>",
  "",
].join("\n");

await writeFile(new URL("../public/sitemap.xml", import.meta.url), xml, "utf8");
console.log(JSON.stringify({ sitemapUrls: uniqueEntries.length, categories: seoCategories.length, parts: partCatalog.length }));
