import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openRegisterModal } from '@/stores/modalStore';
import ClientOnly from './ClientOnly';

const HeroCtaInner: React.FC = () => {
  const [mounted, setMounted] = useState(false);
  const $auth = useStore(isAuthenticated);
  useEffect(() => { setMounted(true); }, []);

  const isAuth = mounted && $auth;

  function scrollToFeatures() {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  }

  if (isAuth) {
    return (
      <a
        href="/panel"
        className="inline-flex items-center justify-center rounded-2xl bg-[#EB5E29] px-7 py-4 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#D85A30]"
      >
        Ir a mi panel
      </a>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={() => openRegisterModal()}
          className="rounded-2xl bg-[#EB5E29] px-7 py-4 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#D85A30]"
        >
          Crear cuenta gratis
        </button>
        <button
          onClick={scrollToFeatures}
          className="rounded-2xl border border-neutral-300 bg-white px-7 py-4 font-semibold text-neutral-700 transition hover:bg-neutral-50"
        >
          Ver cómo funciona ↓
        </button>
      </div>
      <a
        href="/mis-opiniones"
        className="text-sm text-neutral-500 hover:text-[#EB5E29] transition-colors"
      >
        o explorá las opiniones sin registrarte →
      </a>
    </div>
  );
};

const HeroCta: React.FC = () => (
  <ClientOnly>
    <HeroCtaInner />
  </ClientOnly>
);

export default HeroCta;
