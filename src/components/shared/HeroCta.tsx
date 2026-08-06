import React, { useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openRegisterModal } from '@/stores/modalStore';
import ClientOnly from './ClientOnly';

const HeroCtaInner: React.FC = () => {
  const $auth = useStore(isAuthenticated);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  if ($auth) {
    return (
      <a
        href="/panel"
        className="inline-flex items-center justify-center rounded-2xl bg-[#EB5E29] px-7 py-4 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#D85A30]"
      >
        Ir a mi panel
      </a>
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Ingresá un email válido');
      return;
    }
    setError('');
    openRegisterModal(trimmed);
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex w-full max-w-[420px] shadow-lg shadow-orange-500/10 rounded-2xl overflow-hidden border border-neutral-200 bg-white">
        <input
          type="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setError(''); }}
          placeholder="Tu email"
          className="flex-1 px-5 py-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none min-w-0 bg-transparent"
          autoComplete="email"
        />
        <button
          type="submit"
          className="shrink-0 bg-[#EB5E29] px-6 py-4 font-semibold text-white transition hover:bg-[#D85A30] text-sm"
        >
          Empezar
        </button>
      </form>
      {error && <p className="text-xs text-red-500 pl-1">{error}</p>}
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
