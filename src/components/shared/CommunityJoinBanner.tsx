import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openRegisterModal } from '@/stores/modalStore';

/**
 * Shows a "join the community" CTA to unauthenticated users.
 * Hides itself once the user is logged in.
 * Uses mounted+$auth pattern to avoid SSR/hydration mismatch #418.
 */
const CommunityJoinBanner: React.FC = () => {
  const [mounted, setMounted] = useState(false);
  const $auth = useStore(isAuthenticated);
  useEffect(() => { setMounted(true); }, []);

  if (mounted && $auth) return null;

  return (
    <section className="bg-orange-50 py-14 border-t border-orange-100">
      <div className="mx-auto max-w-5xl px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#EB5E29] mb-3">
          Comunidad
        </p>
        <h2 className="text-2xl font-bold text-neutral-900 md:text-3xl">
          Esta opinión la escribió un estudiante de la UBA
        </h2>
        <p className="mt-3 max-w-lg mx-auto text-neutral-600">
          Somos 20 mil compartiendo cómo es cursar cada materia. Sumate gratis.
        </p>
        <button
          onClick={() => openRegisterModal()}
          className="mt-8 inline-flex items-center justify-center rounded-2xl bg-[#EB5E29] px-8 py-4 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#D85A30]"
        >
          Crear cuenta gratis
        </button>
      </div>
    </section>
  );
};

export default CommunityJoinBanner;
