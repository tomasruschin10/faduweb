/**
 * Server-side API helpers for Astro SSR pages. Uses fetch directly so
 * we don't drag the client-side axios instance (which reads nanostores
 * that aren't available on the server) into SSR routes.
 *
 * All helpers point at the public /web endpoints — no JWT required.
 * Endpoints protected by JWT (job-offers, subject/career/:id,
 * subject-category/all/:id) are intentionally not exposed here and
 * their callers degrade gracefully.
 */

// ---------------------------------------------------------------------------
// In-process TTL cache — lives for the lifetime of the server process.
// Suitable for data that changes infrequently (careers, opinion counts, posts).
// ---------------------------------------------------------------------------
const CACHE_TTL_MS = 60_000; // 60 seconds

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const _cache = new Map<string, CacheEntry<unknown>>();

function cachedFetch<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const entry = _cache.get(key) as CacheEntry<T> | undefined;
  if (entry && Date.now() < entry.expiresAt) return Promise.resolve(entry.value);
  return fn().then((value) => {
    _cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    return value;
  });
}

const RAW_BASE =
  import.meta.env.PUBLIC_API_URL || "https://api.masfadu.com/";
const API_BASE = RAW_BASE.endsWith("/") ? RAW_BASE.slice(0, -1) : RAW_BASE;

export const PUBLIC_API_BASE = API_BASE;

// Optional server-only JWT (defined as SERVICE_JWT env var) that the
// deploy can set to unlock JWT-guarded endpoints like /job-offers during
// SSR. If absent we simply return empty arrays.
const SERVICE_JWT =
  (import.meta.env.SERVICE_JWT as string | undefined) || undefined;

export type Faculty = {
  id: number;
  title: string;
  description?: string | null;
  image?: { url?: string } | null;
};

export type Career = {
  id: number;
  name: string;
  faculty_id?: number | null;
};

export type Subject = {
  id: number;
  name: string;
  subject_category_id?: number | null;
  career_id?: number | null;
  chairs?: string[] | null;
  selective?: boolean;
  ai_summary?: string | null;
  opinionsCount?: number | null;
  subjectCategory?: {
    id: number;
    name: string;
    career_id?: number | null;
  } | null;
};

export type WebOpinion = {
  id: number;
  title: string;
  description: string;
  professor?: string | null;
  created_at: string;
  subject_id?: number | null;
  subject?: {
    id: number;
    name: string;
    career_id?: number | null;
  } | null;
  student?: {
    id: number;
    name?: string | null;
    anonymous?: number | boolean;
  } | null;
};

export type WebJobOffer = {
  id: number;
  title: string;
  company: string | null;
  location: string | null;
  description: string | null;
  url: string;
  source: "google_jobs" | "linkedin" | "zonajobs" | "manual";
  source_id: string | null;
  faculty_ids: number[] | null;
  created_at: string;
};

export type WebBlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  faculty_id: number | null;
  author: string;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
};

async function fetchJson<T>(
  path: string,
  opts: { facultyId?: number | null; auth?: boolean } = {},
): Promise<T | null> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (opts.facultyId) headers["x-faculty-id"] = String(opts.facultyId);
    if (opts.auth && SERVICE_JWT) {
      headers["Authorization"] = `Bearer ${SERVICE_JWT}`;
    }
    const res = await fetch(`${API_BASE}${path}`, {
      headers,
      // SSR calls shouldn't hang a page request — bail after 15s.
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (e) {
    if (import.meta.env.DEV) {
      console.warn(`ssr-api fetch failed for ${path}:`, (e as Error).message);
    }
    return null;
  }
}

export async function fetchFaculties(): Promise<Faculty[]> {
  const data = await fetchJson<Faculty[]>("/faculties");
  return data ?? [];
}

export async function fetchFacultyById(id: number): Promise<Faculty | null> {
  const list = await fetchFaculties();
  return list.find((f) => f.id === id) ?? null;
}

export async function fetchCareersByFaculty(
  facultyId: number,
): Promise<Career[]> {
  const data = await fetchJson<Career[] | { data: Career[] }>(
    "/career/all/web",
    { facultyId },
  );
  if (!data) return [];
  return Array.isArray(data) ? data : data.data ?? [];
}

export async function fetchAllCareers(): Promise<Career[]> {
  return cachedFetch("careers:all", async () => {
    const data = await fetchJson<Career[] | { data: Career[] }>("/career/all/web");
    if (!data) return [];
    return Array.isArray(data) ? data : data.data ?? [];
  });
}

export async function fetchCareerById(id: number): Promise<Career | null> {
  const list = await fetchAllCareers();
  return list.find((c) => c.id === id) ?? null;
}

export async function fetchAllSubjects(): Promise<Subject[]> {
  return cachedFetch("subjects:all", async () => {
    const data = await fetchJson<Subject[] | { data: Subject[] }>("/subject/all/web");
    if (!data) return [];
    return Array.isArray(data) ? data : data.data ?? [];
  });
}

export async function fetchSubjectById(id: number): Promise<Subject | null> {
  const list = await fetchAllSubjects();
  return list.find((s) => s.id === id) ?? null;
}

export type OpinionsQuery = {
  limit?: number;
  page?: number;
  search?: string;
  facultyId?: number;
  careerId?: number;
  subjectId?: number;
};

/**
 * GET /opinion/all/web — public with rich filters. Returns up to `limit`
 * opinions, newest first.
 */
export async function fetchOpinions(
  q: OpinionsQuery = {},
): Promise<WebOpinion[]> {
  const params = new URLSearchParams();
  // Backend /opinion/all/web reads "per_page", not "limit" — using correct param name
  if (q.limit) params.set("per_page", String(q.limit));
  if (q.page) params.set("page", String(q.page));
  if (q.search) params.set("search", q.search);
  if (q.facultyId) params.set("faculty_id", String(q.facultyId));
  if (q.careerId) params.set("career_id", String(q.careerId));
  if (q.subjectId) params.set("subject_id", String(q.subjectId));
  const qs = params.toString() ? `?${params.toString()}` : "";
  const data = await fetchJson<
    | WebOpinion[]
    | { data: WebOpinion[]; total?: number }
  >(`/opinion/all/web${qs}`);
  if (!data) return [];
  return Array.isArray(data) ? data : data.data ?? [];
}

/**
 * Same endpoint but also exposes the `total` count — useful for stats
 * counters (faculty card totals, hero numbers, etc). `limit=1` by default
 * so we only pay for the metadata.
 */
export async function fetchOpinionsMeta(
  q: OpinionsQuery = {},
): Promise<{ data: WebOpinion[]; total: number }> {
  const params = new URLSearchParams();
  params.set("limit", String(q.limit ?? 1));
  if (q.facultyId) params.set("faculty_id", String(q.facultyId));
  if (q.careerId) params.set("career_id", String(q.careerId));
  if (q.subjectId) params.set("subject_id", String(q.subjectId));
  const qs = params.toString();
  return cachedFetch(`opinions:meta:${qs}`, async () => {
    const data = await fetchJson<
      | WebOpinion[]
      | { data: WebOpinion[]; total?: number }
    >(`/opinion/all/web?${qs}`);
    if (!data) return { data: [], total: 0 };
    if (Array.isArray(data)) return { data, total: data.length };
    return { data: data.data ?? [], total: data.total ?? 0 };
  });
}

/**
 * GET /opinion/:id/web — single opinion with its subject nested. No auth.
 */
export async function fetchOpinionById(id: number): Promise<WebOpinion | null> {
  const data = await fetchJson<WebOpinion>(`/opinion/${id}/web`);
  return data ?? null;
}

export type OpinionSitemapRow = {
  id: number;
  subject_id: number;
  subject_name: string;
  length: number;
};

/**
 * GET /opinion/sitemap/public?min_length=200 — every opinion long enough
 * to deserve its own indexable page. Used by sitemap.xml.ts.
 */
export async function fetchOpinionSitemap(
  minLength = 200,
): Promise<OpinionSitemapRow[]> {
  return cachedFetch(`opinions:sitemap:${minLength}`, async () => {
    const data = await fetchJson<OpinionSitemapRow[]>(
      `/opinion/sitemap/public?min_length=${minLength}`,
    );
    return data ?? [];
  });
}

/**
 * GET /job-offers/web + GET /offer/all/work/web — merges scraped job
 * offers with legacy work offers so the page always has content.
 */
export async function fetchJobOffers(q: {
  facultyId?: number;
  limit?: number;
  offset?: number;
  perPage?: number;
} = {}): Promise<WebJobOffer[]> {
  const params = new URLSearchParams();
  params.set("limit", String(q.limit ?? q.perPage ?? 20));
  params.set("offset", String(q.offset ?? 0));
  if (q.facultyId) params.set("faculty_id", String(q.facultyId));

  const [scraped, legacy] = await Promise.all([
    fetchJson<{ data: WebJobOffer[]; total?: number }>(
      `/job-offers/web?${params.toString()}`,
    ).then((d) => d?.data ?? []),
    fetchJson<any[]>("/offer/all/work/web").then((d) => {
      if (!Array.isArray(d)) return [];
      return d.map((o: any): WebJobOffer => ({
        id: o.id,
        title: o.title ?? "",
        company: o.partner?.name ?? null,
        location: null,
        description: o.description ?? null,
        url: o.url ?? "",
        source: "manual" as const,
        source_id: null,
        faculty_ids: null,
        created_at: o.created_at ?? "",
      }));
    }),
  ]);

  return [...scraped, ...legacy];
}

/** GET /blog — public list of published posts. */
export async function fetchBlogPosts(q: {
  facultyId?: number;
  limit?: number;
  offset?: number;
} = {}): Promise<{ data: WebBlogPost[]; total: number }> {
  const params = new URLSearchParams();
  params.set("status", "published");
  params.set("limit", String(q.limit ?? 10));
  params.set("offset", String(q.offset ?? 0));
  if (q.facultyId) params.set("faculty_id", String(q.facultyId));
  const qs = params.toString();
  return cachedFetch(`blog:posts:${qs}`, async () => {
    const data = await fetchJson<{ data: WebBlogPost[]; total?: number }>(`/blog?${qs}`);
    return { data: data?.data ?? [], total: data?.total ?? 0 };
  });
}

export type ChairEntry = {
  subject_id: number;
  subject_name: string;
  professor: string;
  opinion_count: number;
};

/**
 * GET /subject/meta/chair-stats-list — returns all (subject_id, professor)
 * pairs that have ≥1 opinion. Used exclusively by the sitemap generator.
 * Threshold aligned with noindex logic in catedra/[id]/[slug].astro.
 */
export async function fetchChairsForSitemap(): Promise<ChairEntry[]> {
  return cachedFetch("chairs:sitemap", async () => {
    const data = await fetchJson<ChairEntry[]>("/subject/meta/chair-stats-list");
    return data ?? [];
  });
}

// ── Career planner ───────────────────────────────────────────────────────────

export type CareerWithCorrelatives = {
  id: number;
  name: string;
  faculty_name: string;
  subjects_with_correlatives: number;
};

/**
 * GET /career/with-correlatives — careers that have at least one subject
 * with prerequisites. Used by the planner index page.
 */
export async function fetchCareersWithCorrelatives(): Promise<CareerWithCorrelatives[]> {
  return cachedFetch('careers:with-correlatives', async () => {
    const data = await fetchJson<CareerWithCorrelatives[]>('/career/with-correlatives');
    return data ?? [];
  });
}

/**
 * GET /subject/career-public/:id — subjects for a career with their
 * prerequisites (subjectParent[]) and category year. Shape matches
 * ApiSubject from planner.ts.
 */
export async function fetchCareerPublicSubjects(careerId: number): Promise<any[]> {
  const data = await fetchJson<any[]>(`/subject/career-public/${careerId}`);
  return data ?? [];
}

export type CorrelativeEntry = { id: number; name: string };

/**
 * GET /subject/meta/correlatives/:id — prerequisite subjects for a given subject.
 * Returns [] if none or on error.
 */
export async function fetchCorrelatives(subjectId: number): Promise<CorrelativeEntry[]> {
  return cachedFetch(`correlatives:${subjectId}`, async () => {
    const data = await fetchJson<CorrelativeEntry[]>(`/subject/meta/correlatives/${subjectId}`);
    return data ?? [];
  });
}

// ── Manual offers (legacy /offer table) ─────────────────────────────────────
//
// RISK: GET /offer/:id is public only because JwtAuthGuard is commented out
// in the backend (offer.controller.ts). If someone re-enables it, this fetch
// will receive 401 and all detail pages will degrade to 404. Watch backend
// deploys — if detail pages start 404ing, check that guard first.

export type ManualOffer = {
  id: number;
  title: string | null;
  company: string | null;
  description: string | null;
  url: string | null;
  end_date: string | null;   // "YYYY-MM-DD" or null (no expiry)
  start_date: string | null;
  approved: boolean;
  created_at: string;
};

/**
 * GET /offer/:id — fetches a single manual (legacy) offer.
 * Returns null if: not found, not approved, endpoint returns 401/403,
 * or any network error. Callers treat null as 404.
 */
export async function fetchManualOfferById(
  id: number,
): Promise<ManualOffer | null> {
  try {
    const data = await fetchJson<any>(`/offer/${id}`);
    if (!data) return null;
    // Treat unapproved offers as non-existent — never expose to crawlers.
    if (!data.approved) return null;
    return {
      id: data.id,
      title: data.title ?? null,
      // Legacy offers store company via the partner relation.
      company: data.partner?.name ?? data.company ?? null,
      description: data.description ?? null,
      url: data.url ?? null,
      end_date: data.end_date ?? null,
      start_date: data.start_date ?? null,
      approved: Boolean(data.approved),
      created_at: data.created_at ?? new Date().toISOString(),
    };
  } catch {
    // Covers 404, 401 (if guard re-enabled), network errors.
    return null;
  }
}

/**
 * GET /offer/all/work/web — active manual offers list (no JWT required).
 * Used by the sitemap generator. Already filtered by end_date >= NOW().
 */
export async function fetchActiveManualOffers(): Promise<ManualOffer[]> {
  try {
    const data = await fetchJson<any[]>("/offer/all/work/web");
    if (!Array.isArray(data)) return [];
    return data
      .filter((o) => o.approved)
      .map((o): ManualOffer => ({
        id: o.id,
        title: o.title ?? null,
        company: o.partner?.name ?? o.company ?? null,
        description: o.description ?? null,
        url: o.url ?? null,
        end_date: o.end_date ?? null,
        start_date: o.start_date ?? null,
        approved: Boolean(o.approved),
        created_at: o.created_at ?? "",
      }));
  } catch {
    return [];
  }
}

// ── Promotions (descuentos) ──────────────────────────────────────────────────
//
// GET /promotions/active is public (no @UseGuards) — intentional since the
// original commit. RISK: if a guard is added in future, this returns [] and
// /descuentos shows the empty state silently.
//
// SECURITY: coupon_code is intentionally stripped here on the server so it
// never appears in the SSR-rendered HTML. The browser never receives it.

export type WebPromotion = {
  id: number;
  title: string;
  description: string;
  discount_percentage: number;
  business_name: string;
  url: string | null;
  start_date: string;
  end_date: string;
  is_featured: boolean;
  image: { id: number; url: string } | null;
  // coupon_code intentionally omitted — stripped server-side before serialization
};

export type WebAdvertisement = {
  id: number;
  title: string;
  url: string;
  date_end: string;
  promotion_id: number | null;
  image: { url: string } | null;
  partner: { name: string } | null;
};

export async function fetchPublicAdvertisements(
  facultyId?: number,
): Promise<WebAdvertisement[]> {
  const qs = facultyId ? `?faculty_id=${facultyId}` : "";
  const data = await fetchJson<any[]>(`/advertisement/all/public${qs}`);
  if (!Array.isArray(data)) return [];
  return data.map((a): WebAdvertisement => ({
    id: a.id,
    title: a.title ?? "",
    url: a.url ?? "",
    date_end: a.date_end ?? "",
    promotion_id: a.promotion_id ?? null,
    image: a.image?.url ? { url: a.image.url } : null,
    partner: a.partner?.name ? { name: a.partner.name } : null,
  }));
}

export async function fetchActivePromotions(): Promise<WebPromotion[]> {
  const data = await fetchJson<any[]>("/promotions/active");
  if (!Array.isArray(data)) return [];
  return data.map((p): WebPromotion => ({
    id: p.id,
    title: p.title ?? "",
    description: p.description ?? "",
    discount_percentage: Number(p.discount_percentage ?? 0),
    business_name: p.business_name ?? "",
    url: p.url ?? null,
    start_date: p.start_date ?? "",
    end_date: p.end_date ?? "",
    is_featured: Boolean(p.is_featured),
    image: p.image?.url ? { id: p.image.id, url: p.image.url } : null,
    // coupon_code: deliberately not mapped
  }));
}

/** GET /blog/:slug — public post detail + related. */
export async function fetchBlogPost(
  slug: string,
): Promise<{ post: WebBlogPost; related: WebBlogPost[] } | null> {
  const data = await fetchJson<{
    post: WebBlogPost;
    related: WebBlogPost[];
  }>(`/blog/${encodeURIComponent(slug)}`);
  if (!data?.post) return null;
  return data;
}

// ── Chair ranking (linkable asset) ───────────────────────────────────────────

export type ChairRankingItem = {
  subject_id: number;
  subject_name: string;
  chair: string;
  ratings_count: number;
  avg_quality: number;
  avg_cost: number;
  url: string;
};

export type FacultyRanking = {
  faculty_id: number;
  faculty_name: string;
  top: ChairRankingItem[];
  bottom: ChairRankingItem[];
  total_rated_chairs: number;
};

/** GET /subject/meta/ranking — TOP y BOTTOM 10 cátedras por facultad. */
export async function fetchChairRanking(): Promise<FacultyRanking[]> {
  return cachedFetch('chair-ranking', async () => {
    const data = await fetchJson<FacultyRanking[]>('/subject/meta/ranking');
    return data ?? [];
  });
}

// ── University waitlist (contador en landings /universidad/[slug]) ──────────

export async function fetchUniversityWaitlistCount(slug: string): Promise<number> {
  try {
    const url = `${API_BASE}/university-waitlist/count?uni=${encodeURIComponent(slug)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return 0;
    const data = await res.json();
    return Number(data?.total ?? 0);
  } catch {
    return 0;
  }
}

export async function fetchAllWaitlistCounts(): Promise<Record<string, number>> {
  try {
    const url = `${API_BASE}/university-waitlist/counts`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return {};
    return (await res.json()) as Record<string, number>;
  } catch {
    return {};
  }
}

// ── Historias UGC (sección /mi-historia-uba) ─────────────────────────────────

export type Historia = {
  id: number;
  nombre: string;
  carrera: string;
  facultad: string | null;
  historia: string;
  created_at: string;
};

export async function fetchHistoriasPublicadas(): Promise<Historia[]> {
  try {
    const url = `${API_BASE}/historia`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.items ?? []) as Historia[];
  } catch {
    return [];
  }
}

// ── Ranking de dificultad por materia (calificaciones de user_subjects) ──────
export type DifficultyRow = {
  id: number;
  name: string;
  faculty_id: number | null;
  faculty: string | null;
  difficulty: number;
  votes: number;
};

/**
 * GET /subject/meta/difficulty-ranking?min=N — materias ordenadas por dificultad
 * (promedio de requirement, escala 1-5) según las calificaciones de estudiantes
 * en la app. Público. Devuelve [] si el backend no responde.
 */
export async function fetchDifficultyRanking(min = 5): Promise<DifficultyRow[]> {
  const data = await fetchJson<any[]>(`/subject/meta/difficulty-ranking?min=${min}`);
  if (!Array.isArray(data)) return [];
  return data.map((r) => ({
    id: Number(r.id),
    name: String(r.name ?? ""),
    faculty_id: r.faculty_id != null ? Number(r.faculty_id) : null,
    faculty: r.faculty ?? null,
    difficulty: Number(r.difficulty),
    votes: Number(r.votes),
  }));
}

// ── Ranking genérico de materias por eje de calificación ─────────────────────
export type RankingRow = {
  id: number;
  name: string;
  faculty_id: number | null;
  faculty: string | null;
  score: number;
  votes: number;
};

/**
 * GET /subject/meta/subject-ranking?metric=M&min=N — materias ordenadas por el
 * promedio del eje M (difficulty | cost | teachers | practical), escala 1-5,
 * según las calificaciones de estudiantes en la app. Público. [] si falla.
 */
export async function fetchSubjectRanking(
  metric: "difficulty" | "cost" | "teachers" | "practical",
  min = 5,
): Promise<RankingRow[]> {
  const data = await fetchJson<any[]>(`/subject/meta/subject-ranking?metric=${metric}&min=${min}`);
  if (!Array.isArray(data)) return [];
  return data.map((r) => ({
    id: Number(r.id),
    name: String(r.name ?? ""),
    faculty_id: r.faculty_id != null ? Number(r.faculty_id) : null,
    faculty: r.faculty ?? null,
    score: Number(r.score),
    votes: Number(r.votes),
  }));
}
