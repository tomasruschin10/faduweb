import type { APIRoute } from "astro";

import { FACULTY_SLUGS } from "@/lib/faculty-slug";
import {
  fetchAllCareers,
  fetchAllSubjects,
} from "@/lib/ssr-api";

export const prerender = false;

const SITE = "https://muyapp.com";

type Entry = {
  loc: string;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: number;
};

function xmlEscape(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Dynamic sitemap generator. Static routes first, then every faculty /
 * career / subject fetched from the public backend endpoints. Falls back
 * to just the static routes if the API is unreachable so we never serve
 * a broken sitemap.
 */
export const GET: APIRoute = async () => {
  const entries: Entry[] = [
    { loc: `${SITE}/`, changefreq: "daily", priority: 1.0 },
    { loc: `${SITE}/download`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/ofertas`, changefreq: "daily", priority: 0.8 },
    { loc: `${SITE}/mis-opiniones`, changefreq: "weekly", priority: 0.6 },
    { loc: `${SITE}/blog`, changefreq: "weekly", priority: 0.6 },
  ];

  for (const f of FACULTY_SLUGS) {
    entries.push({
      loc: `${SITE}/facultad/${f.slug}`,
      changefreq: "weekly",
      priority: 0.8,
    });
  }

  try {
    const [careers, subjects] = await Promise.all([
      fetchAllCareers(),
      fetchAllSubjects(),
    ]);
    for (const c of careers) {
      entries.push({
        loc: `${SITE}/carrera/${c.id}`,
        changefreq: "weekly",
        priority: 0.7,
      });
    }
    for (const s of subjects) {
      entries.push({
        loc: `${SITE}/materia/${s.id}`,
        changefreq: "weekly",
        priority: 0.6,
      });
    }
  } catch {
    // ignore, fall back to the static set
  }

  const urls = entries
    .map(
      (e) => `  <url>
    <loc>${xmlEscape(e.loc)}</loc>
    ${e.changefreq ? `<changefreq>${e.changefreq}</changefreq>` : ""}
    ${typeof e.priority === "number" ? `<priority>${e.priority.toFixed(1)}</priority>` : ""}
  </url>`,
    )
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    },
  });
};
