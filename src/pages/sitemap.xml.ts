import type { APIRoute } from "astro";

import { FACULTY_SLUGS, slugify } from "@/lib/faculty-slug";
import { UNIVERSIDADES } from "@/data/universidades";
import {
  fetchActiveManualOffers,
  fetchAllCareers,
  fetchAllSubjects,
  fetchBlogPosts,
  fetchCareersWithCorrelatives,
  fetchChairsForSitemap,
  fetchOpinionSitemap,
} from "@/lib/ssr-api";

export const prerender = false;

const SITE = "https://muyapp.com";

type Entry = {
  loc: string;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: number;
  lastmod?: string;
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
    { loc: `${SITE}/descuentos`, changefreq: "weekly", priority: 0.7 },
    { loc: `${SITE}/mis-opiniones`, changefreq: "weekly", priority: 0.6 },
    { loc: `${SITE}/blog`, changefreq: "weekly", priority: 0.6 },
    { loc: `${SITE}/plan-de-estudios`, changefreq: "weekly", priority: 0.8 },
    { loc: `${SITE}/rankings/catedras-mejor-y-peor-2027`, changefreq: "weekly", priority: 0.8 },
    { loc: `${SITE}/cbc`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/como-anotarse-uba`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/inscripcion-uba-2027`, changefreq: "weekly", priority: 0.95 },
    { loc: `${SITE}/materias-faciles-uba`, changefreq: "monthly", priority: 0.7 },
    { loc: `${SITE}/siu-fadu`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/final-libre-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/recursar-materia-uba`, changefreq: "monthly", priority: 0.7 },
    { loc: `${SITE}/asistente`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/materias-mas-dificiles-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/materias-mas-caras-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/materias-mejores-docentes-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/materias-mas-practicas-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/convalidaciones-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/uba-es-gratis`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/como-estudiar-uba`, changefreq: "monthly", priority: 0.7 },
    { loc: `${SITE}/que-carrera-uba`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/mejores-catedras-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/jerga-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/sobre-muy-app`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/carreras-cortas-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/carreras-nocturnas-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/beca-sarmiento-uba`, changefreq: "monthly", priority: 0.7 },
    { loc: `${SITE}/pasantias-uba`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/universidades`, changefreq: "weekly", priority: 0.9 },
    { loc: `${SITE}/ranking-universidades-argentina-2027`, changefreq: "weekly", priority: 0.95 },
    { loc: `${SITE}/estudiar-medicina-argentina`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/estudiar-ingenieria-informatica-argentina`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/estudiar-abogacia-argentina`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/estudiar-psicologia-argentina`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/estudiar-diseno-grafico-argentina`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/uba-vs-utn`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/up-vs-uade`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/uca-vs-uade`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/austral-vs-ditella`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/itba-vs-ingenieria-uba`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/como-anotarse-utn`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/mejores-carreras-utn`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/sedes-utn`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/ingenieria-sistemas-utn`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/ingreso-utn`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/finales-utn`, changefreq: "monthly", priority: 0.75 },
    // UNLP
    { loc: `${SITE}/como-anotarse-unlp`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/mejores-carreras-unlp`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/sedes-unlp`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/medicina-unlp`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/ingreso-unlp`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/finales-unlp`, changefreq: "monthly", priority: 0.75 },
    // UP
    { loc: `${SITE}/como-anotarse-up`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/mejores-carreras-up`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/sedes-up`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/diseno-grafico-up`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/ingreso-up`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/finales-up`, changefreq: "monthly", priority: 0.75 },
    // Hubs y comparadores nuevos
    { loc: `${SITE}/up-vs-uca`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/estudiar-arquitectura-argentina`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/estudiar-contador-publico-argentina`, changefreq: "monthly", priority: 0.9 },
    // UCA
    { loc: `${SITE}/como-anotarse-uca`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/mejores-carreras-uca`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/sedes-uca`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/derecho-uca`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/becas-uca`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/finales-uca`, changefreq: "monthly", priority: 0.75 },
    // UADE
    { loc: `${SITE}/como-anotarse-uade`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/mejores-carreras-uade`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/sedes-uade`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/administracion-uade`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/becas-uade`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/finales-uade`, changefreq: "monthly", priority: 0.75 },
    // Comparadores UBA vs privadas / UNLP
    { loc: `${SITE}/uba-vs-uca`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/uba-vs-uade`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/uba-vs-up`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/uba-vs-unlp`, changefreq: "monthly", priority: 0.9 },
    // UNC
    { loc: `${SITE}/como-anotarse-unc`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/mejores-carreras-unc`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/ciudad-universitaria-unc`, changefreq: "monthly", priority: 0.8 },
    { loc: `${SITE}/medicina-unc`, changefreq: "monthly", priority: 0.9 },
    { loc: `${SITE}/ingreso-unc`, changefreq: "monthly", priority: 0.85 },
    { loc: `${SITE}/finales-unc`, changefreq: "monthly", priority: 0.75 },
    // Hubs por carrera (alto volumen)
    { loc: `${SITE}/estudiar-enfermeria-argentina`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/estudiar-nutricion-argentina`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/estudiar-marketing-argentina`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/estudiar-veterinaria-argentina`, changefreq: "monthly", priority: 0.9 },
    // Herramientas interactivas (contenido único)
    { loc: `${SITE}/calculadora-promedio-uba`, changefreq: "monthly", priority: 0.98 },
    { loc: `${SITE}/comparar-universidades`, changefreq: "weekly", priority: 0.95 },
    { loc: `${SITE}/sueldos-carreras-argentina`, changefreq: "monthly", priority: 0.98 },
    { loc: `${SITE}/uba-o-privada`, changefreq: "monthly", priority: 0.98 },
    { loc: `${SITE}/armador-horarios-uba`, changefreq: "monthly", priority: 0.98 },
    { loc: `${SITE}/mi-historia-uba`, changefreq: "weekly", priority: 0.9 },
    { loc: `${SITE}/costo-total-privada`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/cv-estudiante-uba`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/preguntas-frecuentes-uba`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/stats-uba`, changefreq: "monthly", priority: 0.9 },
    // Guías longform (pillar content)
    { loc: `${SITE}/guia-medicina-uba-completa`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/guia-arquitectura-uba-completa`, changefreq: "monthly", priority: 0.95 },
    { loc: `${SITE}/guia-ingenieria-sistemas-uba-completa`, changefreq: "monthly", priority: 0.95 },
  ];

  // Landings por universidad (Argentina + LatAm)
  for (const u of UNIVERSIDADES) {
    entries.push({
      loc: `${SITE}/universidad/${u.slug}`,
      changefreq: "monthly",
      priority: u.pais === "Argentina" ? 0.8 : 0.6,
    });
  }

  for (const f of FACULTY_SLUGS) {
    entries.push({
      loc: `${SITE}/facultad/${f.slug}`,
      changefreq: "weekly",
      priority: 0.8,
    });
  }

  try {
    const [careers, subjects, chairs, manualOffers] = await Promise.all([
      fetchAllCareers().catch((e: unknown) => {
        console.error("[sitemap] fetchAllCareers failed:", e);
        return [] as Awaited<ReturnType<typeof fetchAllCareers>>;
      }),
      fetchAllSubjects().catch((e: unknown) => {
        console.error("[sitemap] fetchAllSubjects failed:", e);
        return [] as Awaited<ReturnType<typeof fetchAllSubjects>>;
      }),
      fetchChairsForSitemap().catch((e: unknown) => {
        console.error("[sitemap] fetchChairsForSitemap failed:", e);
        return [] as Awaited<ReturnType<typeof fetchChairsForSitemap>>;
      }),
      fetchActiveManualOffers().catch((e: unknown) => {
        console.error("[sitemap] fetchActiveManualOffers failed:", e);
        return [] as Awaited<ReturnType<typeof fetchActiveManualOffers>>;
      }),
    ]);

    // Fetch all published blog posts (paginate until exhausted)
    let offset = 0;
    const pageSize = 100;
    while (true) {
      const { data: posts, total } = await fetchBlogPosts({ limit: pageSize, offset });
      for (const p of posts) {
        entries.push({
          loc: `${SITE}/blog/${p.slug}`,
          lastmod: p.published_at ?? undefined,
          changefreq: "monthly",
          priority: 0.7,
        });
      }
      offset += posts.length;
      if (offset >= total || posts.length === 0) break;
    }

    for (const c of careers) {
      entries.push({
        loc: `${SITE}/carrera/${c.id}`,
        changefreq: "weekly",
        priority: 0.7,
      });
    }

    // Planes de estudio por carrera — solo carreras con correlativas cargadas
    try {
      const planCareers = await fetchCareersWithCorrelatives();
      for (const c of planCareers) {
        entries.push({
          loc: `${SITE}/plan-de-estudios/${c.id}/${slugify(c.name)}`,
          changefreq: "monthly",
          priority: 0.8,
        });
      }
    } catch (e) {
      console.error("[sitemap] fetchCareersWithCorrelatives failed:", e);
    }

    // CBC por carrera — solo carreras que tienen materias de CBC cargadas.
    // El label no es uniforme (Ciclo Básico Común / Primer Ciclo - CBC /
    // Primer Año (CBC) / CBC (o UBA XXI)), por eso el match es por regex.
    try {
      const CBC_SITEMAP_RE = /b[a\u00e1]sico com[u\u00fa]n|cbc/i;
      const careerById = new Map(careers.map((c) => [c.id, c]));
      const cbcCareerIds = new Set<number>();
      for (const s of subjects) {
        const nm = s.subjectCategory?.name || "";
        if (!CBC_SITEMAP_RE.test(nm)) continue;
        const cid = s.career_id ?? s.subjectCategory?.career_id ?? null;
        if (cid != null) cbcCareerIds.add(cid);
      }
      for (const cid of cbcCareerIds) {
        const c = careerById.get(cid);
        if (!c) continue;
        entries.push({
          loc: `${SITE}/cbc/${c.id}/${slugify(c.name)}`,
          changefreq: "monthly",
          priority: 0.7,
        });
      }
    } catch (e) {
      console.error("[sitemap] CBC block failed:", e);
    }

    for (const s of subjects) {
      if (!s.opinionsCount) continue;
      entries.push({
        loc: `${SITE}/materia/${s.id}/${slugify(s.name)}`,
        changefreq: "weekly",
        priority: 0.6,
      });
    }
    for (const c of chairs) {
      entries.push({
        loc: `${SITE}/catedra/${c.subject_id}/${slugify(c.professor)}`,
        changefreq: "monthly",
        priority: 0.5,
      });
    }
    // UGC: opiniones largas (≥ 200 chars) como páginas indexables.
    try {
      const opinionRows = await fetchOpinionSitemap(200);
      for (const r of opinionRows) {
        if (!r.subject_name) continue;
        entries.push({
          loc: `${SITE}/opinion/${r.id}/${slugify(r.subject_name)}`,
          changefreq: "monthly",
          priority: 0.4,
        });
      }
    } catch (e) {
      console.error("[sitemap] fetchOpinionSitemap failed:", e);
    }

    for (const o of manualOffers) {
      const parts = [o.title, o.company]
        .filter((s): s is string => !!s)
        .map((s) => slugify(s));
      const slug = [...parts, String(o.id)].join("-").replace(/-{2,}/g, "-");
      entries.push({
        loc: `${SITE}/ofertas/${slug}`,
        lastmod: o.start_date ?? o.created_at,
        changefreq: "weekly",
        priority: 0.7,
      });
    }
  } catch (err) {
    console.error("[sitemap] unexpected error in dynamic section:", err);
  }

  // Deduplicate by loc — two professor variants that slugify identically
  // (e.g. "Perez" / "Pérez") would otherwise emit the same URL twice.
  const seen = new Set<string>();
  const unique = entries.filter((e) => {
    if (seen.has(e.loc)) return false;
    seen.add(e.loc);
    return true;
  });

  const urls = unique
    .map(
      (e) => `  <url>
    <loc>${xmlEscape(e.loc)}</loc>
    ${e.lastmod ? `<lastmod>${e.lastmod.slice(0, 10)}</lastmod>` : ""}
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
