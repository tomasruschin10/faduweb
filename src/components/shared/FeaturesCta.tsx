import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openRegisterModal } from '@/stores/modalStore';

const btnClass =
  'inline-flex items-center justify-center rounded-2xl bg-[#EB5E29] px-10 py-4 text-base font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#D85A30]';

export default function FeaturesCta() {
  const $auth = useStore(isAuthenticated);

  if ($auth) {
    return <a href="/panel" className={btnClass}>Ir a mi panel →</a>;
  }

  return (
    <button onClick={() => openRegisterModal()} className={btnClass}>
      Crear cuenta gratis
    </button>
  );
}
