import React from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openLoginModal, openRegisterModal } from '@/stores/modalStore';
import ClientOnly from './ClientOnly';

const HeaderCtaInner: React.FC = () => {
  const $auth = useStore(isAuthenticated);

  if ($auth) {
    return (
      <a
        href="/panel"
        className="inline-flex items-center justify-center rounded-xl bg-[#EB5E29] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D85A30]"
      >
        Ir a mi panel
      </a>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => openRegisterModal()}
        className="inline-flex items-center justify-center rounded-xl bg-[#EB5E29] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D85A30] cursor-pointer"
      >
        Crear cuenta
      </button>
      <button
        onClick={openLoginModal}
        className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:border-neutral-400 cursor-pointer"
      >
        Iniciar sesión
      </button>
    </div>
  );
};

const HeaderCta: React.FC = () => (
  <ClientOnly>
    <HeaderCtaInner />
  </ClientOnly>
);

export default HeaderCta;
