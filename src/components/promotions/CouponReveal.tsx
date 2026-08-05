import React, { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openLoginModal } from '@/stores/modalStore';
import Api from '@/services';

interface Props {
  promotionId: number;
}

type FetchState = 'idle' | 'loading' | 'done' | 'error';

const CouponRevealInner: React.FC<Props> = ({ promotionId }) => {
  const $isAuthenticated = useStore(isAuthenticated);
  const [fetchState, setFetchState] = useState<FetchState>('idle');
  const [coupon, setCoupon] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!$isAuthenticated) {
      // reset if user logs out
      setFetchState('idle');
      setCoupon(null);
      return;
    }

    let cancelled = false;
    setFetchState('loading');

    Api.get<{ coupon_code: string | null }>(`/promotions/${promotionId}/coupon`)
      .then((data) => {
        if (cancelled) return;
        setCoupon(data.coupon_code ?? null);
        setFetchState('done');
      })
      .catch(() => {
        if (cancelled) return;
        setFetchState('error');
      });

    return () => { cancelled = true; };
  }, [$isAuthenticated, promotionId]);

  const handleCopy = async () => {
    if (!coupon) return;
    try {
      await navigator.clipboard.writeText(coupon);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard not available — no-op
    }
  };

  // No autenticado
  if (!$isAuthenticated) {
    return (
      <div className="mt-3">
        <button
          onClick={openLoginModal}
          className="text-xs text-[#EB5E29] underline underline-offset-2 hover:text-[#D85A30] transition-colors"
        >
          Iniciá sesión para ver el código
        </button>
      </div>
    );
  }

  // Cargando
  if (fetchState === 'idle' || fetchState === 'loading') {
    return (
      <div className="mt-3 h-7 w-28 animate-pulse rounded-full bg-orange-100" />
    );
  }

  // Error de red o 401
  if (fetchState === 'error') {
    return (
      <div className="mt-3">
        <span className="text-xs text-neutral-400">No se pudo cargar el código</span>
      </div>
    );
  }

  // Sin cupón (coupon_code es null en DB)
  if (!coupon) return null;

  // Cupón disponible — pill copiable
  return (
    <div className="mt-3">
      <button
        onClick={handleCopy}
        title="Clic para copiar"
        className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#EB5E29] bg-orange-50 px-3 py-1 transition hover:bg-orange-100 active:scale-95"
      >
        <span className="font-mono text-sm font-bold tracking-widest text-[#EB5E29]">
          {coupon}
        </span>
        <span className="text-xs text-[#EB5E29]/70">
          {copied ? '✓ Copiado' : 'Copiar'}
        </span>
      </button>
    </div>
  );
};

// Envuelto en ClientOnly para evitar mismatch de SSR con nanostores
const CouponReveal: React.FC<Props> = (props) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;
  return <CouponRevealInner {...props} />;
};

export default CouponReveal;
