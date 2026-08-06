import React from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import ClientOnly from './ClientOnly';

const CTA_CLASS =
  'inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition';

const HeaderCtaInner: React.FC = () => {
  const $auth = useStore(isAuthenticated);

  if ($auth) {
    return (
      <a href="/panel" className={`${CTA_CLASS} bg-[#EB5E29] hover:bg-[#D85A30]`}>
        Ir a mi panel
      </a>
    );
  }

  return (
    <a href="/download" className={`${CTA_CLASS} bg-[#EB5E29] hover:bg-[#D85A30]`}>
      Descargar app
    </a>
  );
};

const HeaderCta: React.FC = () => (
  <ClientOnly>
    <HeaderCtaInner />
  </ClientOnly>
);

export default HeaderCta;
