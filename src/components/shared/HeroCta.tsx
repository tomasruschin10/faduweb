import React from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import ClientOnly from './ClientOnly';

const BTN_CLASS =
  'inline-flex items-center justify-center rounded-2xl px-7 py-4 font-semibold text-white shadow-lg shadow-orange-500/20 transition';

const HeroCtaInner: React.FC = () => {
  const $auth = useStore(isAuthenticated);

  if ($auth) {
    return (
      <a href="/panel" className={`${BTN_CLASS} bg-[#EB5E29] hover:bg-[#D85A30]`}>
        Ir a mi panel
      </a>
    );
  }

  return (
    <a href="/download" className={`${BTN_CLASS} bg-[#EB5E29] hover:bg-[#D85A30]`}>
      Descargar gratis
    </a>
  );
};

const HeroCta: React.FC = () => (
  <ClientOnly>
    <HeroCtaInner />
  </ClientOnly>
);

export default HeroCta;
