import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { currentUser } from '@/stores/authStore';
import { getUserSubjectCategories } from '@/services/subject.service';
import Api from '@/services';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';
import type { PlannedYear } from '@/lib/planner';

// ── Types ─────────────────────────────────────────────────────────────────────

type SavedPlan = {
  id: number;
  name: string | null;
  career_id: number;
  target_years: number;
  approved_subject_ids: number[];
  plan_snapshot: PlannedYear[];
  created_at: string;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function allSubjectsInPlan(plan: PlannedYear[]): { id: number; name: string }[] {
  return plan.flatMap((yr) => yr.quarters.flatMap((qt) => qt.subjects));
}

// ── PlanCard ──────────────────────────────────────────────────────────────────

function PlanCard({
  plan,
  approvedNow,
  onDelete,
}: {
  plan: SavedPlan;
  approvedNow: Set<number>;
  onDelete: (id: number) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const allSubjects = allSubjectsInPlan(plan.plan_snapshot);
  const total = allSubjects.length;
  const done = allSubjects.filter((s) => approvedNow.has(s.id)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await Api.delete(`user-plan/${plan.id}`);
      toast.success('Plan eliminado');
      onDelete(plan.id);
    } catch {
      toast.error('No se pudo eliminar el plan');
      setDeleting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-neutral-900 leading-snug truncate">
              {plan.name || 'Plan sin nombre'}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-400">
              {plan.target_years} {plan.target_years === 1 ? 'año' : 'años'} objetivo
              {plan.created_at ? ` · Guardado el ${formatDate(plan.created_at)}` : ''}
            </p>
          </div>
          <button
            onClick={handleDelete}
            disabled={deleting}
            title="Eliminar plan"
            className="shrink-0 p-1.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Progress */}
        {total > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-neutral-600">
                {done} de {total} materias completadas
              </span>
              <span className="text-xs font-semibold text-[#EB5E29]">{pct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#EB5E29] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Toggle */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-2.5 border-t border-neutral-100 text-xs font-medium text-neutral-500 hover:bg-neutral-50 transition-colors"
      >
        <span>{expanded ? 'Ocultar distribución' : 'Ver distribución por año'}</span>
        <svg
          className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
        >
          <path d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Year grid */}
      {expanded && plan.plan_snapshot.length > 0 && (
        <div className="px-5 pb-5 pt-3 space-y-6 border-t border-neutral-100">
          {plan.plan_snapshot.map((yr) => (
            <div key={yr.year}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-bold text-neutral-900 uppercase tracking-wide">
                  Año {yr.year}
                </span>
                <div className="h-px flex-1 bg-neutral-100" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {yr.quarters.map((qt) => (
                  <div
                    key={qt.quarter}
                    className="rounded-xl border border-neutral-100 bg-neutral-50 p-3"
                  >
                    <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-wide text-[#EB5E29]">
                      {qt.quarter === 1 ? '1er cuatrimestre' : '2do cuatrimestre'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {qt.subjects.map((s) => {
                        const isApproved = approvedNow.has(s.id);
                        return (
                          <span
                            key={s.id}
                            className={`rounded-full px-2.5 py-1 text-xs transition ${
                              isApproved
                                ? 'bg-neutral-200 text-neutral-400 line-through'
                                : 'bg-white border border-neutral-200 text-neutral-700'
                            }`}
                          >
                            {s.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── PlansView (main) ──────────────────────────────────────────────────────────

export default function PlansView() {
  const $user = useStore(currentUser);

  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [approvedNow, setApprovedNow] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!$user?.id) return;

    Promise.all([
      Api.get<SavedPlan[]>('user-plan'),
      $user.career_id ? getUserSubjectCategories($user.career_id) : Promise.resolve([]),
    ])
      .then(([savedPlans, categories]) => {
        setPlans(Array.isArray(savedPlans) ? savedPlans : []);
        const approved = new Set<number>(
          categories
            .flatMap((cat) => cat.subject)
            .filter((s) => s.userSubject?.status === 'approved')
            .map((s) => s.id),
        );
        setApprovedNow(approved);
      })
      .catch(() => {
        toast.error('No se pudieron cargar los planes');
      })
      .finally(() => setLoading(false));
  }, [$user?.id, $user?.career_id]);

  function removePlan(id: number) {
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }

  // ── Loading ───────────────────────────────────────────────────────────────

  if (!$user || loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
      </div>
    );
  }

  // ── Empty state ───────────────────────────────────────────────────────────

  if (plans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-neutral-300 py-16 text-center">
        <p className="text-sm text-neutral-500">Todavía no guardaste ningún plan.</p>
        <a
          href="/planificador"
          className="rounded-xl bg-[#EB5E29] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D85A30]"
        >
          Ir al planificador →
        </a>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-neutral-500">
          {plans.length} {plans.length === 1 ? 'plan guardado' : 'planes guardados'}
        </p>
        <a
          href="/planificador"
          className="text-xs font-semibold text-[#EB5E29] hover:underline"
        >
          + Nuevo plan
        </a>
      </div>

      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          approvedNow={approvedNow}
          onDelete={removePlan}
        />
      ))}
    </div>
  );
}
