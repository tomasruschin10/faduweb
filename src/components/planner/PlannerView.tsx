import { useState, useMemo, useCallback } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { buildPlan, type ApiSubject, type PlanResult } from '@/lib/planner';
import { track } from '@/lib/amplitude';
import { openRegisterModal } from '@/stores/modalStore';
import Api from '@/services';
import { toast } from 'sonner';

// ── Props ─────────────────────────────────────────────────────────────────────

type Props = {
  subjects: ApiSubject[];
  careerName: string;
  careerId: number;
  facultyName: string;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function parsedYear(s: ApiSubject): number {
  const raw = s.subjectCategory?.year ?? null;
  if (!raw) return 1;
  const n = parseInt(raw, 10);
  return isNaN(n) || n <= 0 ? 1 : n;
}

const ORDINALS = ['1er', '2do', '3er', '4to', '5to', '6to', '7mo', '8vo', '9no', '10mo'];
function yearLabel(n: number): string {
  return (ORDINALS[n - 1] ?? `${n}to`) + ' año';
}

// ── Component ─────────────────────────────────────────────────────────────────

type Step = 'year' | 'target' | 'result';

export function PlannerView({ subjects, careerName, careerId, facultyName }: Props) {
  const $isAuth = useStore(isAuthenticated);

  // ── Derived from subjects ──────────────────────────────────────────────────
  const availableYears = useMemo(() => {
    const set = new Set<number>();
    for (const s of subjects) {
      const n = parsedYear(s);
      if (n > 0) set.add(n);
    }
    return [...set].sort((a, b) => a - b);
  }, [subjects]);

  const maxYear = availableYears[availableYears.length - 1] ?? 5;

  const subjectsByYear = useMemo(() => {
    const map = new Map<number, ApiSubject[]>();
    // year 0 = CBC
    for (const s of subjects) {
      const raw = s.subjectCategory?.year;
      const n = raw !== null && raw !== undefined ? parseInt(raw, 10) : 1;
      const key = isNaN(n) ? 1 : n < 0 ? 1 : n;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return [...map.entries()].sort(([a], [b]) => a - b);
  }, [subjects]);

  // ── State ──────────────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>('year');
  const [selectedYear, setSelectedYear] = useState<number>(0); // 0 = "Recién empiezo"
  const [approvedIds, setApprovedIds] = useState<Set<number>>(new Set());
  const [targetYears, setTargetYears] = useState<number>(maxYear);
  const [result, setResult] = useState<PlanResult | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // ── Actions ────────────────────────────────────────────────────────────────

  function pickYear(year: number) {
    setSelectedYear(year);
    // Pre-approve all subjects from years before `year`
    const ids = new Set(
      subjects
        .filter((s) => {
          const raw = s.subjectCategory?.year;
          if (raw === null || raw === undefined) return false;
          const n = parseInt(raw, 10);
          return !isNaN(n) && n < year;
        })
        .map((s) => s.id),
    );
    setApprovedIds(ids);
    const remaining = Math.max(1, maxYear - Math.max(0, year - 1));
    setTargetYears(remaining);
    setStep('target');
  }

  const runPlan = useCallback(
    (ids: Set<number>, years: number) => {
      const r = buildPlan(subjects, [...ids], years);
      setResult(r);
      if (r.feasible) {
        track('Planificador armado', {
          career_id: careerId,
          target_years: years,
          total_subjects: r.totalSubjects,
        });
      }
      return r;
    },
    [subjects, careerId],
  );

  function handleSubmit() {
    const r = runPlan(approvedIds, targetYears);
    if (r) setStep('result');
  }

  function toggleApproved(id: number) {
    setApprovedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      runPlan(next, targetYears);
      return next;
    });
  }

  function tryMoreYears(minYears: number) {
    setTargetYears(minYears);
    runPlan(approvedIds, minYears);
  }

  function reset() {
    setStep('year');
    setResult(null);
    setShowPicker(false);
    setSaved(false);
  }

  async function savePlan() {
    if (!result || !result.feasible || saving || saved) return;
    setSaving(true);
    try {
      await Api.post('user-plan', {
        career_id: careerId,
        target_years: result.targetYears,
        approved_subject_ids: [...approvedIds],
        plan_snapshot: result.plan,
        name: `Mi plan de ${careerName}`,
      });
      setSaved(true);
      toast.success('Plan guardado', {
        description: 'Podés verlo en tu panel.',
        action: { label: 'Ver planes →', onClick: () => { window.location.href = '/panel/planes'; } },
        duration: 6000,
      });
    } catch {
      toast.error('No se pudo guardar el plan. Intentá de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  function downloadPdf() {
    if (!result?.feasible) return;

    const quarterLabel = (q: number) =>
      q === 1 ? '1er cuatrimestre' : '2do cuatrimestre';

    const yearsHtml = result.plan
      .map(
        (yr) => `
      <div class="year">
        <div class="year-header">AÑO ${yr.year}</div>
        <div class="quarters">
          ${yr.quarters
            .map(
              (qt) => `
            <div class="quarter">
              <div class="quarter-label">${quarterLabel(qt.quarter)}</div>
              <ul>
                ${qt.subjects.map((s) => `<li>${s.name}</li>`).join('')}
              </ul>
            </div>`,
            )
            .join('')}
        </div>
      </div>`,
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Plan de carrera — ${careerName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; color: #171717; padding: 32px; font-size: 13px; }
    h1 { font-size: 22px; font-weight: 700; margin-bottom: 2px; }
    .meta { color: #737373; font-size: 12px; margin-bottom: 24px; }
    .year { margin-bottom: 24px; }
    .year-header { font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #737373; border-bottom: 1px solid #e5e5e5; padding-bottom: 6px; margin-bottom: 10px; }
    .quarters { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .quarter-label { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: #EB5E29; margin-bottom: 6px; }
    ul { list-style: none; display: flex; flex-direction: column; gap: 4px; }
    li { background: #f5f5f5; border-radius: 6px; padding: 4px 10px; font-size: 12px; color: #404040; }
    .disclaimer { margin-top: 24px; border: 1px solid #e5e5e5; border-radius: 8px; padding: 12px 14px; font-size: 11px; color: #737373; background: #fafafa; }
    .footer { margin-top: 20px; font-size: 10px; color: #a3a3a3; text-align: center; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <h1>${careerName}</h1>
  <p class="meta">${facultyName} · UBA · ${result.totalSubjects} materias en ${result.targetYears} ${result.targetYears === 1 ? 'año' : 'años'}</p>
  ${yearsHtml}
  <div class="disclaimer">ℹ ${result.disclaimer}</div>
  <div class="footer">Generado con muyapp.com/planificador</div>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.addEventListener('load', () => {
      win.print();
    });
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 text-xs text-neutral-500">
        <a href="/planificador" className="hover:text-[#EB5E29]">
          Planificador
        </a>
        <span className="mx-2">›</span>
        <span className="text-neutral-900">{careerName}</span>
      </nav>

      <h1 className="text-2xl font-bold text-neutral-900 md:text-3xl">
        {careerName}
      </h1>
      {facultyName && (
        <p className="mt-1 text-sm text-neutral-500">{facultyName} · UBA</p>
      )}

      <div className="mt-8">
        {/* ── STEP 1: Year picker ───────────────────────────────────── */}
        {step === 'year' && (
          <section>
            <h2 className="text-lg font-semibold text-neutral-900">
              ¿En qué año de la carrera estás?
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Precargamos como aprobadas las materias de los años anteriores.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <button
                onClick={() => pickYear(0)}
                className="rounded-xl border-2 border-neutral-200 bg-white px-4 py-4 text-left transition hover:border-[#EB5E29] hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-[#EB5E29]/30"
              >
                <span className="block font-semibold text-neutral-900">
                  Recién empiezo
                </span>
                <span className="block text-xs text-neutral-500 mt-0.5">
                  Sin materias aprobadas
                </span>
              </button>
              {availableYears.map((y) => (
                <button
                  key={y}
                  onClick={() => pickYear(y)}
                  className="rounded-xl border-2 border-neutral-200 bg-white px-4 py-4 text-left transition hover:border-[#EB5E29] hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-[#EB5E29]/30"
                >
                  <span className="block font-semibold text-neutral-900">
                    {yearLabel(y)}
                  </span>
                  <span className="block text-xs text-neutral-500 mt-0.5">
                    {subjects.filter((s) => {
                      const raw = s.subjectCategory?.year;
                      if (!raw) return false;
                      const n = parseInt(raw, 10);
                      return !isNaN(n) && n < y;
                    }).length}{' '}
                    aprobadas
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── STEP 2: Target years ──────────────────────────────────── */}
        {step === 'target' && (
          <section>
            <button
              onClick={() => setStep('year')}
              className="mb-6 flex items-center gap-1 text-sm text-neutral-500 hover:text-[#EB5E29]"
            >
              <svg className="size-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M15 18l-6-6 6-6" />
              </svg>
              Volver
            </button>

            <h2 className="text-lg font-semibold text-neutral-900">
              ¿En cuántos años querés terminar?
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {approvedIds.size > 0
                ? `Tenés ${approvedIds.size} materias cargadas como aprobadas.`
                : 'Empezamos desde cero.'}
            </p>

            <div className="mt-8 flex flex-col items-center gap-4">
              <span className="text-5xl font-bold text-[#EB5E29]">
                {targetYears}
              </span>
              <span className="text-sm text-neutral-500">
                {targetYears === 1 ? 'año' : 'años'}
              </span>
              <input
                type="range"
                min={1}
                max={Math.min(10, maxYear + 2)}
                value={targetYears}
                onChange={(e) => setTargetYears(Number(e.target.value))}
                className="mt-2 w-full max-w-xs accent-[#EB5E29]"
              />
              <div className="flex w-full max-w-xs justify-between text-xs text-neutral-400">
                <span>1 año</span>
                <span>{Math.min(10, maxYear + 2)} años</span>
              </div>
            </div>

            <div className="mt-8 flex justify-center">
              <button
                onClick={handleSubmit}
                className="rounded-2xl bg-[#EB5E29] px-8 py-3 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#D85A30]"
              >
                Armar mi plan →
              </button>
            </div>
          </section>
        )}

        {/* ── STEP 3: Result ────────────────────────────────────────── */}
        {step === 'result' && result && (
          <section>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-neutral-900">
                  Tu plan de carrera
                </h2>
                {result.feasible && (
                  <p className="mt-0.5 text-sm text-neutral-500">
                    {result.totalSubjects} materias en {result.targetYears}{' '}
                    {result.targetYears === 1 ? 'año' : 'años'}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                {result.feasible && $isAuth && (
                  <button
                    onClick={savePlan}
                    disabled={saving || saved}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      saved
                        ? 'border-green-200 bg-green-50 text-green-700 cursor-default'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:border-[#EB5E29]/50 hover:text-[#EB5E29]'
                    }`}
                  >
                    {saved ? (
                      <>
                        <svg className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path d="M5 13l4 4L19 7" />
                        </svg>
                        Guardado
                      </>
                    ) : saving ? (
                      'Guardando…'
                    ) : (
                      <>
                        <svg className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
                          <path d="M17 21v-8H7v8M7 3v5h8" />
                        </svg>
                        Guardar plan
                      </>
                    )}
                  </button>
                )}
                {result.feasible && (
                  <button
                    onClick={downloadPdf}
                    className="flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 transition hover:border-[#EB5E29]/50 hover:text-[#EB5E29]"
                  >
                    <svg className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path d="M12 3v12m0 0l-4-4m4 4l4-4M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2" />
                    </svg>
                    Descargar PDF
                  </button>
                )}
                <button
                  onClick={reset}
                  className="text-xs text-neutral-400 hover:text-[#EB5E29]"
                >
                  Empezar de nuevo
                </button>
              </div>
            </div>

            {/* Infeasible */}
            {!result.feasible && (
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-6">
                <p className="font-semibold text-orange-900">{result.message}</p>
                <p className="mt-1 text-sm text-orange-700">
                  Con las correlativas de esta carrera, el mínimo es{' '}
                  {result.minYears} {result.minYears === 1 ? 'año' : 'años'}.
                </p>
                <button
                  onClick={() => tryMoreYears(result.minYears)}
                  className="mt-4 rounded-xl bg-[#EB5E29] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#D85A30]"
                >
                  Intentar con {result.minYears}{' '}
                  {result.minYears === 1 ? 'año' : 'años'}
                </button>
              </div>
            )}

            {/* Feasible grid */}
            {result.feasible && (
              <>
                <div className="space-y-8">
                  {result.plan.map((yr) => (
                    <div key={yr.year}>
                      <div className="mb-3 flex items-center gap-3">
                        <span className="text-base font-bold text-neutral-900">
                          AÑO {yr.year}
                        </span>
                        <div className="h-px flex-1 bg-neutral-200" />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {yr.quarters.map((qt) => (
                          <div
                            key={qt.quarter}
                            className="rounded-xl border border-neutral-200 bg-white p-4"
                          >
                            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#EB5E29]">
                              {qt.quarter === 1
                                ? '1er cuatrimestre'
                                : '2do cuatrimestre'}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {qt.subjects.map((s) => (
                                <span
                                  key={s.id}
                                  className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-700"
                                >
                                  {s.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Disclaimer */}
                <div className="mt-8 flex gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-500">
                  <span className="shrink-0 text-base">ℹ</span>
                  <p>{result.disclaimer}</p>
                </div>

                {/* CTA */}
                <div className="mt-8 rounded-2xl bg-gradient-to-br from-[#EB5E29] to-[#D85A30] p-6 text-center text-white">
                  {$isAuth ? (
                    <>
                      <h3 className="text-lg font-bold">¿Qué estás cursando?</h3>
                      <p className="mt-1 text-sm text-white/80">
                        Marcá tus materias aprobadas y en curso desde tu panel.
                      </p>
                      <a
                        href="/panel/materias"
                        className="mt-4 inline-block rounded-xl bg-white px-6 py-2.5 font-semibold text-[#EB5E29] transition hover:bg-neutral-100"
                      >
                        Ir a mi panel →
                      </a>
                    </>
                  ) : (
                    <>
                      <h3 className="text-lg font-bold">Guardá tu plan</h3>
                      <p className="mt-1 text-sm text-white/80">
                        Creá tu cuenta gratuita para guardar el plan y seguir tu
                        progreso en la app.
                      </p>
                      <button
                        onClick={() => openRegisterModal()}
                        className="mt-4 rounded-xl bg-white px-6 py-2.5 font-semibold text-[#EB5E29] transition hover:bg-neutral-100"
                      >
                        Crear cuenta gratis →
                      </button>
                    </>
                  )}
                </div>

                {/* Subject picker accordion */}
                <details
                  className="mt-6 rounded-xl border border-neutral-200"
                  onToggle={(e) => setShowPicker((e.currentTarget as HTMLDetailsElement).open)}
                >
                  <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-neutral-700 hover:text-[#EB5E29]">
                    Ajustar qué materias aprobaste
                    <span className="ml-2 text-xs text-neutral-400">
                      ({approvedIds.size} aprobadas)
                    </span>
                  </summary>
                  <div className="border-t border-neutral-200 p-4">
                    <p className="mb-4 text-xs text-neutral-500">
                      Marcá exactamente las materias que ya aprobaste para
                      afinar el plan.
                    </p>
                    <div className="space-y-5">
                      {subjectsByYear.map(([year, list]) => (
                        <div key={year}>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">
                            {year === 0 ? 'CBC' : yearLabel(year)}
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {list.map((s) => (
                              <label
                                key={s.id}
                                className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs text-neutral-700 transition hover:border-[#EB5E29]/40 hover:bg-orange-50"
                              >
                                <input
                                  type="checkbox"
                                  checked={approvedIds.has(s.id)}
                                  onChange={() => toggleApproved(s.id)}
                                  className="accent-[#EB5E29]"
                                />
                                <span className="leading-tight">{s.name}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
