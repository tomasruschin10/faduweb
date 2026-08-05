import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { BookOpen, FlaskConical, Loader2, Zap } from "lucide-react";
import { currentUser } from "@/stores/authStore";
import { getUserSubjectCategories } from "@/services/subject.service";
import Api from "@/services";

// ── Types ─────────────────────────────────────────────────────────────────────

type ProfileStats = {
  approved_count: number;
  groups_count: number;
  resources_count: number;
  opinions_count: number;
  active_weeks: number;
  points: number;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function Skel({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded bg-neutral-200 ${className ?? ""}`} />
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function PerfilView() {
  const $user = useStore(currentUser);

  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [inProgressNames, setInProgressNames] = useState<string[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);

  useEffect(() => {
    if (!$user?.id || !$user?.career_id) return;

    Api.get<ProfileStats>(`user/${$user.id}/profile-stats`)
      .then(setStats)
      .catch(() => {})
      .finally(() => setStatsLoading(false));

    getUserSubjectCategories($user.career_id)
      .then((cats) => {
        const names = cats
          .flatMap((c) => c.subject)
          .filter((s) => s.userSubject?.status === "in_progress")
          .map((s) => s.name);
        setInProgressNames(names);
      })
      .catch(() => {})
      .finally(() => setSubjectsLoading(false));
  }, [$user?.id, $user?.career_id]);

  // ── Auth guard ────────────────────────────────────────────────────────────

  if (!$user) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
      </div>
    );
  }

  // ── Derived header values ─────────────────────────────────────────────────

  const firstName = $user.name?.trim().split(/\s+/)[0] ?? "";
  const initial = firstName[0]?.toUpperCase() ?? "?";

  const career = ($user as any).career;
  const careerName: string = career?.name ?? "";
  const facultyName: string =
    career?.faculty?.title ?? career?.faculty?.name ?? "";
  const yearNum: number | null = career?.year ?? ($user as any).year ?? null;

  const subtitleParts = [
    careerName,
    facultyName,
    yearNum != null ? `${yearNum}º año` : null,
  ].filter(Boolean) as string[];

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-2xl mx-auto pb-10">

      {/* ── Header card ─────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-[#EB5E29] to-[#C94B1A] px-6 pt-8 pb-6 rounded-b-3xl shadow-sm">
        {/* Avatar */}
        <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mb-3">
          <span className="text-2xl font-bold text-white">{initial}</span>
        </div>

        {/* Name */}
        <h1 className="text-xl font-bold text-white leading-tight">{firstName}</h1>

        {/* Subtitle */}
        {subtitleParts.length > 0 && (
          <p className="text-sm text-white/75 mt-0.5">
            {subtitleParts.join(" · ")}
          </p>
        )}

        {/* Stats row */}
        <div className="flex items-center gap-0 mt-5 bg-white/10 rounded-2xl divide-x divide-white/20 overflow-hidden">
          {statsLoading ? (
            <>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex-1 flex flex-col items-center py-3 gap-1">
                  <Skel className="h-5 w-8 bg-white/20" />
                  <Skel className="h-3 w-12 bg-white/20" />
                </div>
              ))}
            </>
          ) : (
            <>
              <StatBadge value={stats?.approved_count ?? 0} label="aprobadas" />
              <StatBadge value={stats?.points ?? 0} label="puntos" />
              <StatBadge value={stats?.groups_count ?? 0} label="grupos" />
            </>
          )}
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      <div className="px-4 pt-6 flex flex-col gap-6">

        {/* Cursando ahora */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] font-bold text-[#DA673A] tracking-wide">
              CURSANDO AHORA
            </p>
            <a
              href="/panel/materias"
              className="text-xs text-[#EB5E29] hover:underline font-medium"
            >
              Editar
            </a>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-100">
            {subjectsLoading ? (
              <div className="p-4 space-y-3">
                {[0, 1, 2].map((i) => (
                  <Skel key={i} className="h-4 w-full" />
                ))}
              </div>
            ) : inProgressNames.length === 0 ? (
              <p className="px-4 py-5 text-sm text-neutral-400 text-center">
                Tocá{" "}
                <a href="/panel/materias" className="text-[#EB5E29] font-medium underline">
                  Editar
                </a>{" "}
                para marcar las materias que cursás este cuatrimestre.
              </p>
            ) : (
              inProgressNames.map((name) => (
                <div key={name} className="px-4 py-3 flex items-center gap-3">
                  <BookOpen className="w-4 h-4 text-[#EB5E29] shrink-0" />
                  <span className="text-sm text-neutral-800">{name}</span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Logros */}
        <section>
          <p className="text-[11px] font-bold text-[#DA673A] tracking-wide mb-3">
            LOGROS
          </p>

          <div className="grid grid-cols-3 gap-3">
            {statsLoading ? (
              <>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-neutral-200 bg-white p-4 flex flex-col items-center gap-2"
                  >
                    <Skel className="h-6 w-10" />
                    <Skel className="h-3 w-16" />
                  </div>
                ))}
              </>
            ) : (
              <>
                <LogroCard
                  value={stats?.opinions_count ?? 0}
                  label="opiniones"
                  Icon={<span className="text-xl">💬</span>}
                />
                <LogroCard
                  value={stats?.resources_count ?? 0}
                  label="materiales"
                  Icon={<FlaskConical className="w-5 h-5 text-[#EB5E29]" />}
                />
                <LogroCard
                  value={stats?.active_weeks ?? 0}
                  label="semanas activo"
                  Icon={<Zap className="w-5 h-5 text-[#EB5E29]" />}
                />
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatBadge({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex-1 flex flex-col items-center py-3">
      <span className="text-lg font-bold text-white leading-tight">
        {value.toLocaleString("es-AR")}
      </span>
      <span className="text-[11px] text-white/70 mt-0.5">{label}</span>
    </div>
  );
}

function LogroCard({
  value,
  label,
  Icon,
}: {
  value: number;
  label: string;
  Icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white px-3 py-4 flex flex-col items-center gap-1.5">
      {Icon}
      <span className="text-lg font-bold text-neutral-900 leading-tight">
        {value}
      </span>
      <span className="text-[11px] text-neutral-400 text-center leading-tight">
        {label}
      </span>
    </div>
  );
}
