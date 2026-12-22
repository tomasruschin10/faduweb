import type { APIRoute } from "astro";
import { fetchBlogPosts } from "@/lib/ssr-api";

export const GET: APIRoute = async () => {
  const { data: posts } = await fetchBlogPosts({ limit: 50 });

  function esc(s: string | null | undefined): string {
    return (s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  const items = posts
    .map((p) => {
      const url = `https://muyapp.com/blog/${p.slug}`;
      const date = new Date(p.published_at || p.created_at).toUTCString();
      const description = p.excerpt || p.seo_description || p.title;
      return `
    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${esc(description)}</description>
      <pubDate>${date}</pubDate>
      <author>hola@muyapp.com (${esc(p.author || "Muy App")})</author>
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Muy App — Blog UBA</title>
    <link>https://muyapp.com/blog</link>
    <description>Guías, cátedras y recursos para estudiantes de la UBA. Hecho por estudiantes.</description>
    <language>es-AR</language>
    <atom:link href="https://muyapp.com/feed.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
