import React, { useEffect, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import { currentUser } from "@/stores/authStore";
import { getUserSubjectCategories } from "@/services/subject.service";
import Api from "@/services";

// ── Types ─────────────────────────────────────────────────────────────────────

type OpinionTag = {
  tag: { name: string };
};

type Opinion = {
  id: number;
  title: string;
  description: string;
  professor: string | null;
  created_at: string;
  subject?: { id: number; name: string } | null;
  opinionTags?: OpinionTag[];
  answersCount?: number;
  isNew?: boolean;
};

type Meta = {
  total_elements: number;
  current_page: number;
  per_page: number;
  total_pages: number;
};

type SubjectOption = { id: number; name: string };

const PER_PAGE = 10;

// ── Helpers ───────────────────────────────────────────────────────────────────

function relativeDate(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / 86400000);
  if (days === 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;
  if (days < 30) return `hace ${Math.floor(days / 7)} sem.`;
  const months = Math.floor(days / 30);
  return `hace ${months} ${months === 1 ? "mes" : "meses"}`;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function OpinionesView() {
  const $user = useStore(currentUser);

  // Subjects for filter dropdown
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);

  // Opinions
  const [opinions, setOpinions] = useState<Opinion[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [subjectId, setSubjectId] = useState<number | "">("");
  const [page, setPage] = useState(1);

  // Debounce search
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // ── Load subjects (for filter) ────────────────────────────────────────────

  useEffect(() => {
    if (!$user?.career_id) return;
    getUserSubjectCategories($user.career_id)
      .then((cats) => {
        const opts = cats
          .flatMap((c) => c.subject)
          .map((s) => ({ id: s.id, name: s.name }))
          .sort((a, b) => a.name.localeCompare(b.name, "es"));
        setSubjects(opts);
      })
      .catch(() => {})
      .finally(() => setSubjectsLoading(false));
  }, [$user?.career_id]);

  // ── Debounce search input ─────────────────────────────────────────────────

  function onSearchChange(val: string) {
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1);
    }, 400);
  }

  // ── Fetch opinions ────────────────────────────────────────────────────────

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("per_page", String(PER_PAGE));
    params.set("page", String(page));
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (subjectId) params.set("subject_id", String(subjectId));

    Api.get<{ data: Opinion[]; meta: Meta }>(`/opinion/all/web?${params}`)
      .then((res) => {
        // API may return array or paginated envelope
        if (Array.isArray(res)) {
          setOpinions(res as unknown as Opinion[]);
          setMeta(null);
        } else {
          setOpinions(res.data ?? []);
          setMeta(res.meta ?? null);
        }
      })
      .catch(() => {
        setOpinions([]);
        setMeta(null);
      })
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, subjectId]);

  // Reset page on filter change
  function onSubjectChange(val: number | "") {
    setSubjectId(val);
    setPage(1);
  }

  const totalPages = meta?.total_pages ?? 1;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-3xl mx-auto pb-10">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por materia, cátedra o contenido…"
            className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-neutral-200 bg-white text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition"
          />
        </div>

        {/* Subject filter */}
        <div className="sm:w-56">
          {subjectsLoading ? (
            <div className="h-9 rounded-xl bg-neutral-200 animate-pulse" />
          ) : (
            <select
              value={subjectId}
              onChange={(e) =>
                onSubjectChange(
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full py-2 pl-3 pr-8 text-sm rounded-xl border border-neutral-200 bg-white text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition appearance-none"
            >
              <option value="">Todas las materias</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
        </div>
      ) : opinions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-neutral-900">
            No hay opiniones con esos filtros.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setDebouncedSearch("");
              setSubjectId("");
              setPage(1);
            }}
            className="mt-3 text-sm text-[#EB5E29] hover:underline"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {opinions.map((op) => (
            <OpinionCard key={op.id} opinion={op} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="flex items-center gap-1 px-4 py-2 rounded-xl border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>
          <span className="text-sm text-neutral-500">
            Página {page} de {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="flex items-center gap-1 px-4 py-2 rounded-xl border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

// ── OpinionCard ───────────────────────────────────────────────────────────────

function OpinionCard({ opinion: op }: { opinion: Opinion }) {
  const tags = op.opinionTags?.map((t) => t.tag?.name).filter(Boolean) ?? [];

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 hover:border-neutral-300 transition-colors">
      {/* Header: materia + cátedra + fecha */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          {op.subject?.name && (
            <span className="text-xs font-semibold text-[#EB5E29] uppercase tracking-wide">
              {op.subject.name}
            </span>
          )}
          {op.professor && (
            <span className="text-xs text-neutral-400 ml-2">
              · {op.professor}
            </span>
          )}
        </div>
        <span className="text-xs text-neutral-400 shrink-0">
          {relativeDate(op.created_at)}
        </span>
      </div>

      {/* Title */}
      <h3 className="text-sm font-semibold text-neutral-900 leading-snug mb-1">
        {op.title}
      </h3>

      {/* Description */}
      {op.description && (
        <p className="text-sm text-neutral-500 leading-relaxed line-clamp-3">
          {op.description}
        </p>
      )}

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-full bg-orange-50 text-[#EB5E29] text-[11px] font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      {op.answersCount !== undefined && op.answersCount > 0 && (
        <p className="mt-2 text-xs text-neutral-400">
          {op.answersCount} {op.answersCount === 1 ? "respuesta" : "respuestas"}
        </p>
      )}
    </div>
  );
}
