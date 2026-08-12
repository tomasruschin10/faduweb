import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated, currentUser as currentUserAtom, login } from '@/stores/authStore';
import { faculties, fetchFaculties } from '@/stores/facultyStore';
import { track } from '@/lib/amplitude';
import { toast } from 'sonner';
import type { Career } from '@/interfaces/Career';
import type { UserSubjectCategory } from '@/services/subject.service';
import { getCareersByFaculty } from '@/services/career.service';
import { getUserSubjectCategories, createUserSubject } from '@/services/subject.service';
import { updateUser, revalidateToken } from '@/services/auth.service';

// ── Helpers ──────────────────────────────────────────────────────────────────

// Returns true when the name field looks like a machine-generated placeholder
// (email local part, single underscore, empty, etc.) rather than a real name.
function isPlaceholderName(name: string | null | undefined): boolean {
  if (!name || name.trim() === '' || name === '_') return true;
  // Real names typically contain a space or non-alphanumeric chars; email local
  // parts tend to be all alphanumeric/dots/underscores with no spaces.
  const trimmed = name.trim();
  return /^[a-z0-9._]+$/i.test(trimmed) && !trimmed.includes(' ');
}

// ── Component ─────────────────────────────────────────────────────────────────

const OnboardingView: React.FC = () => {
  const $isAuthenticated = useStore(isAuthenticated);
  const $user = useStore(currentUserAtom);   // reactive — updates after login()
  const $faculties = useStore(faculties);

  // Step: 1=name, 2=faculty, 3=career, 4=subjects
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const initialStepSet = useRef(false);      // run step-detection only once

  // Step 1 — name + lastname
  const [name, setName] = useState('');
  const [lastname, setLastname] = useState('');

  // Step 2 — faculty
  const [facultiesLoading, setFacultiesLoading] = useState(false);

  // Step 3 — career
  const [careers, setCareers] = useState<Career[]>([]);
  const [careersLoading, setCareersLoading] = useState(false);

  // Step 4 — subjects
  const [categories, setCategories] = useState<UserSubjectCategory[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<number>>(new Set());
  const [subjectsLoading, setSubjectsLoading] = useState(false);

  const [updating, setUpdating] = useState(false);

  // ── Auth guard ─────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!$isAuthenticated) window.location.href = '/';
  }, [$isAuthenticated]);

  // ── Determine initial step once the user is loaded ─────────────────────────
  //
  // New users (registered with email+password only):
  //   faculty_id: null, name looks like email local part → start at step 1
  //
  // Stuck users (Aug-7 bug — registered with old form, faculty_id lost):
  //   faculty_id: null, but name is real → start at step 2 (faculty)
  //
  // Users with faculty_id but no career_id (edge case / returning):
  //   → start at step 3 (career), load careers from existing faculty_id

  useEffect(() => {
    if (initialStepSet.current || !$user) return;
    initialStepSet.current = true;

    // Pre-fill whatever name we have (may be overwritten by the user in step 1)
    if ($user.name && !isPlaceholderName($user.name)) setName($user.name);
    if ($user.lastname && !isPlaceholderName($user.lastname)) setLastname($user.lastname);

    if ($user.faculty_id) {
      // Already has a faculty — skip to career
      setStep(3);
      loadCareers($user.faculty_id);
    } else if (!isPlaceholderName($user.name)) {
      // Has a real name but no faculty — Aug-7 stuck users
      setStep(2);
    }
    // else: brand-new user, stay at step 1 (default)
  }, [$user]);

  // ── Load faculties when entering step 2 ───────────────────────────────────

  useEffect(() => {
    if (step !== 2 || $faculties.length > 0) return;
    setFacultiesLoading(true);
    fetchFaculties().finally(() => setFacultiesLoading(false));
  }, [step, $faculties.length]);

  // ── Helpers ────────────────────────────────────────────────────────────────

  async function loadCareers(facultyId: number) {
    setCareersLoading(true);
    try {
      const c = await getCareersByFaculty(facultyId);
      setCareers(c);
    } catch {
      toast.error('Error al cargar las carreras');
    } finally {
      setCareersLoading(false);
    }
  }

  // ── Step handlers ──────────────────────────────────────────────────────────

  const handleNameSubmit = async () => {
    if (updating || !$user) return;
    const trimmedName = name.trim();
    if (!trimmedName) { toast.error('Ingresá tu nombre'); return; }
    setUpdating(true);
    try {
      const fd = new FormData();
      fd.append('name', trimmedName);
      fd.append('lastname', lastname.trim());
      await updateUser($user.id, fd);
      track('Onboarding nombre completado');
      setStep(2);
    } catch {
      toast.error('Error al guardar tu nombre. Intentá de nuevo.');
    } finally {
      setUpdating(false);
    }
  };

  const handleFacultySelect = async (facultyId: number) => {
    if (updating || !$user) return;
    setUpdating(true);
    try {
      const fd = new FormData();
      fd.append('faculty_id', String(facultyId));
      await updateUser($user.id, fd);
      const newToken = await revalidateToken();
      login(newToken);
      track('Onboarding facultad completada', { faculty_id: facultyId });
      // Load careers using the local facultyId (don't wait for JWT to refresh)
      await loadCareers(facultyId);
      setStep(3);
    } catch {
      toast.error('Error al guardar la facultad. Intentá de nuevo.');
    } finally {
      setUpdating(false);
    }
  };

  const handleCareerSelect = async (careerId: number) => {
    if (updating || !$user) return;
    setUpdating(true);
    try {
      const fd = new FormData();
      fd.append('career_id', String(careerId));
      await updateUser($user.id, fd);
      const newToken = await revalidateToken();
      login(newToken);
      track('Onboarding paso 1', { career_id: careerId });
      setSubjectsLoading(true);
      setStep(4);
      const cats = await getUserSubjectCategories(careerId);
      setCategories(cats);
    } catch (err: any) {
      const status = err?.response?.status;
      const body = err?.response?.data;
      console.error('Error actualizando carrera. Status:', status, 'Body:', JSON.stringify(body));
      toast.error(`Error al guardar la carrera (${status ?? 'sin respuesta'})`, {
        description: typeof body === 'string' ? body : JSON.stringify(body),
        duration: 6000,
      });
    } finally {
      setUpdating(false);
      setSubjectsLoading(false);
    }
  };

  const toggleSubject = (subjectId: number) => {
    setSelectedSubjectIds(prev => {
      const next = new Set(prev);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.add(subjectId);
      return next;
    });
  };

  const handleFinish = async () => {
    if (!$user) return;
    track('Onboarding completado', { subjects_selected: selectedSubjectIds.size });
    if (selectedSubjectIds.size > 0) {
      await Promise.allSettled(
        [...selectedSubjectIds].map(subjectId => createUserSubject($user.id, subjectId))
      );
    }
    window.location.href = '/panel';
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!$isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-white flex flex-col items-center px-4 py-12">

      {/* Progress indicator */}
      <div className="flex items-center gap-2 mb-10">
        {([1, 2, 3, 4] as const).map((n, i) => (
          <React.Fragment key={n}>
            {i > 0 && <div className="w-10 h-0.5 bg-neutral-200" />}
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                step === n
                  ? 'bg-[#EB5E29] text-white'
                  : step > n
                  ? 'bg-neutral-300 text-neutral-600'
                  : 'bg-neutral-100 text-neutral-400'
              }`}
            >
              {n}
            </div>
          </React.Fragment>
        ))}
        <span className="ml-2 text-xs text-neutral-400">Paso {step} de 4</span>
      </div>

      <div className="w-full max-w-lg">

        {/* ── Step 1: Name ── */}
        {step === 1 && (
          <>
            <h1 className="text-2xl font-bold text-neutral-900 mb-1">¿Cómo te llamás?</h1>
            <p className="text-sm text-neutral-500 mb-6">
              Así te van a ver tus compañeros en el chat y en las opiniones.
            </p>
            <div className="space-y-3">
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Nombre"
                autoFocus
                disabled={updating}
                className="w-full px-5 py-4 rounded-xl border border-neutral-200 text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#EB5E29] transition-colors"
              />
              <input
                type="text"
                value={lastname}
                onChange={e => setLastname(e.target.value)}
                placeholder="Apellido (opcional)"
                disabled={updating}
                onKeyDown={e => { if (e.key === 'Enter') handleNameSubmit(); }}
                className="w-full px-5 py-4 rounded-xl border border-neutral-200 text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#EB5E29] transition-colors"
              />
            </div>
            <button
              onClick={handleNameSubmit}
              disabled={updating || !name.trim()}
              className="mt-5 w-full bg-[#EB5E29] text-white font-semibold py-3.5 rounded-xl hover:bg-[#D85A30] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {updating ? 'Guardando...' : 'Continuar'}
            </button>
          </>
        )}

        {/* ── Step 2: Faculty ── */}
        {step === 2 && (
          <>
            <h1 className="text-2xl font-bold text-neutral-900 mb-1">¿En qué facultad cursás?</h1>
            <p className="text-sm text-neutral-500 mb-6">
              Elegí tu facultad para ver las carreras disponibles.
            </p>
            {facultiesLoading && $faculties.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="h-14 rounded-xl bg-neutral-100 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {$faculties.map(faculty => (
                  <button
                    key={faculty.id}
                    onClick={() => handleFacultySelect(faculty.id)}
                    disabled={updating}
                    className="w-full text-left px-5 py-4 rounded-xl border border-neutral-200 text-neutral-900 font-medium text-sm hover:border-[#EB5E29] hover:text-[#EB5E29] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {faculty.title}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── Step 3: Career ── */}
        {step === 3 && (
          <>
            <h1 className="text-2xl font-bold text-neutral-900 mb-1">¿Qué estudiás?</h1>
            <p className="text-sm text-neutral-500 mb-6">
              Elegí tu carrera para personalizar tu panel.
            </p>
            {careersLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-14 rounded-xl bg-neutral-100 animate-pulse" />
                ))}
              </div>
            ) : careers.length === 0 ? (
              <p className="text-sm text-neutral-400">
                No encontramos carreras para tu facultad. Contactá a soporte.
              </p>
            ) : (
              <div className="space-y-3">
                {careers.map(career => (
                  <button
                    key={career.id}
                    onClick={() => handleCareerSelect(career.id)}
                    disabled={updating}
                    className="w-full text-left px-5 py-4 rounded-xl border border-neutral-200 text-neutral-900 font-medium text-sm hover:border-[#EB5E29] hover:text-[#EB5E29] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {career.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── Step 4: Subjects ── */}
        {step === 4 && (
          <>
            <h1 className="text-2xl font-bold text-neutral-900 mb-1">¿Qué estás cursando?</h1>
            <p className="text-sm text-neutral-500 mb-6">
              Marcá las materias de este cuatrimestre.
            </p>
            {subjectsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-12 rounded-xl bg-neutral-100 animate-pulse" />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <p className="text-sm text-neutral-400 mb-8">
                No hay materias cargadas para tu carrera todavía. Podés agregarlas desde tu panel.
              </p>
            ) : (
              <div className="space-y-6 mb-8">
                {categories.map(cat => (
                  <div key={cat.id}>
                    <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                      {cat.name}
                    </p>
                    <div className="space-y-2">
                      {cat.subject.map(s => (
                        <label
                          key={s.id}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors ${
                            selectedSubjectIds.has(s.id)
                              ? 'border-[#EB5E29] bg-orange-50'
                              : 'border-neutral-200 hover:border-neutral-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="w-4 h-4 accent-[#EB5E29]"
                            checked={selectedSubjectIds.has(s.id)}
                            onChange={() => toggleSubject(s.id)}
                          />
                          <span className="text-sm text-neutral-800">{s.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleFinish}
                className="w-full bg-[#EB5E29] text-white font-semibold py-3 rounded-xl hover:bg-[#D85A30] transition-colors cursor-pointer"
              >
                Listo
              </button>
              <button
                onClick={() => {
                  track('Onboarding materias omitido');
                  window.location.href = '/panel';
                }}
                className="text-sm text-neutral-400 hover:text-neutral-600 transition-colors text-center cursor-pointer"
              >
                lo hago después →
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default OnboardingView;
