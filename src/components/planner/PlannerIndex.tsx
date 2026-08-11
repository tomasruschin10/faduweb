import { useState, useMemo } from 'react';
import type { CareerWithCorrelatives } from '@/lib/ssr-api';

type Props = {
  careers: CareerWithCorrelatives[];
};

export function PlannerIndex({ careers }: Props) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return careers;
    return careers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.faculty_name.toLowerCase().includes(q),
    );
  }, [careers, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, CareerWithCorrelatives[]>();
    for (const c of filtered) {
      if (!map.has(c.faculty_name)) map.set(c.faculty_name, []);
      map.get(c.faculty_name)!.push(c);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  return (
    <div>
      {/* Search */}
      <div className="relative mb-8">
        <svg
          className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-neutral-400 pointer-events-none"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          placeholder="Buscá tu carrera o facultad…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl border border-neutral-200 bg-white py-3 pl-11 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#EB5E29] focus:outline-none focus:ring-2 focus:ring-[#EB5E29]/20"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
          >
            ✕
          </button>
        )}
      </div>

      {/* Stats */}
      <p className="mb-6 text-sm text-neutral-500">
        {filtered.length === careers.length
          ? `${careers.length} carreras de ${grouped.length} facultades`
          : `${filtered.length} resultado${filtered.length !== 1 ? 's' : ''}`}
      </p>

      {/* Grouped list */}
      {grouped.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center text-sm text-neutral-500">
          No encontramos carreras que coincidan con "{query}".
        </div>
      ) : (
        <div className="space-y-10">
          {grouped.map(([faculty, list]) => (
            <div key={faculty}>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#EB5E29]">
                {faculty}
              </h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((c) => (
                  <a
                    key={c.id}
                    href={`/planificador/${c.id}`}
                    className="group flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm font-medium text-neutral-800 transition hover:border-[#EB5E29]/60 hover:bg-orange-50 hover:text-[#EB5E29]"
                  >
                    <span className="leading-snug">{c.name}</span>
                    <svg
                      className="ml-2 size-4 shrink-0 text-neutral-300 transition group-hover:text-[#EB5E29]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
