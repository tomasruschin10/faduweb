import React, { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated, getCurrentUser, login } from '@/stores/authStore';
import { track } from '@/lib/amplitude';
import { toast } from 'sonner';
import type { Career } from '@/interfaces/Career';
import { getCareersByFaculty } from '@/services/career.service';
import { getUserSubjectCategories, createUserSubject, type UserSubjectCategory } from '@/services/subject.service';
import { updateUser, revalidateToken } from '@/services/auth.service';

const OnboardingView: React.FC = () => {
  const $isAuthenticated = useStore(isAuthenticated);
  const currentUser = getCurrentUser();

  const [step, setStep] = useState<1 | 2>(1);
  const [careers, setCareers] = useState<Career[]>([]);
  const [selectedCareerId, setSelectedCareerId] = useState<number | null>(null);
  const [categories, setCategories] = useState<UserSubjectCategory[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<Set<number>>(new Set());
  const [careersLoading, setCareersLoading] = useState(true);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!$isAuthenticated) {
      window.location.href = '/';
    }
  }, [$isAuthenticated]);

  useEffect(() => {
    if (!currentUser) return;
    console.log('[OnboardingView] currentUser completo:', JSON.stringify(currentUser, null, 2));
    const facultyId = currentUser.faculty_id;
    if (!facultyId) {
      toast.error('No se encontró tu facultad', { description: 'Contactá a soporte.' });
      setCareersLoading(false);
      return;
    }
    getCareersByFaculty(facultyId)
      .then(setCareers)
      .catch(() => toast.error('Error al cargar las carreras'))
      .finally(() => setCareersLoading(false));
  }, [currentUser?.id]);

  const handleCareerSelect = async (careerId: number) => {
    if (!currentUser || updating) return;
    setUpdating(true);
    try {
      const formData = new FormData();
      formData.append('career_id', String(careerId));
      await updateUser(currentUser.id, formData);
      const newToken = await revalidateToken();
      login(newToken);
      setSelectedCareerId(careerId);
      track('Onboarding paso 1', { career_id: careerId });
      setSubjectsLoading(true);
      setStep(2);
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
    if (!currentUser) return;
    track('Onboarding completado', { subjects_selected: selectedSubjectIds.size });
    if (selectedSubjectIds.size > 0) {
      await Promise.allSettled(
        [...selectedSubjectIds].map(subjectId => createUserSubject(currentUser.id, subjectId))
      );
    }
    window.location.href = '/panel';
  };

  if (!$isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-white flex flex-col items-center px-4 py-12">
      {/* Progress indicator */}
      <div className="flex items-center gap-2 mb-10">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
            step === 1 ? 'bg-[#EB5E29] text-white' : 'bg-neutral-200 text-neutral-500'
          }`}
        >
          1
        </div>
        <div className="w-16 h-0.5 bg-neutral-200" />
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
            step === 2 ? 'bg-[#EB5E29] text-white' : 'bg-neutral-200 text-neutral-500'
          }`}
        >
          2
        </div>
        <span className="ml-2 text-xs text-neutral-400">Paso {step} de 2</span>
      </div>

      <div className="w-full max-w-lg">
        {/* Step 1 — Career */}
        {step === 1 && (
          <>
            <h1 className="text-2xl font-bold text-neutral-900 mb-1">¿Qué estudiás?</h1>
            <p className="text-sm text-neutral-500 mb-6">Elegí tu carrera para personalizar tu panel.</p>
            {careersLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-14 rounded-xl bg-neutral-100 animate-pulse" />
                ))}
              </div>
            ) : careers.length === 0 ? (
              <p className="text-sm text-neutral-400">No encontramos carreras para tu facultad.</p>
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

        {/* Step 2 — Subjects */}
        {step === 2 && (
          <>
            <h1 className="text-2xl font-bold text-neutral-900 mb-1">¿Qué estás cursando?</h1>
            <p className="text-sm text-neutral-500 mb-6">Marcá las materias de este cuatrimestre.</p>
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
                onClick={() => { track('Onboarding materias omitido'); window.location.href = '/panel'; }}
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
