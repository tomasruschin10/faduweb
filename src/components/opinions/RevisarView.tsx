import React, { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openLoginModal } from '@/stores/modalStore';
import { approveOpinion, getOpinionTotals, getPendingOpinions, rejectOpinion, type OpinionTotals, type PendingOpinion } from '@/services/guest-opinion.service';

const btn = 'rounded-xl px-5 py-3 text-sm font-semibold transition disabled:opacity-50';

const RevisarView: React.FC = () => {
  const $logged = useStore(isAuthenticated);
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<PendingOpinion[] | null>(null);
  const [totals, setTotals] = useState<OpinionTotals | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || !$logged) return;
    setError(null);
    getOpinionTotals().then(setTotals).catch(() => undefined);
    getPendingOpinions().then(setItems).catch((e) =>
      setError(e?.response?.status === 403 ? 'Esta cuenta no tiene permiso para revisar opiniones.' : 'No se pudieron cargar. Recargá la página.'));
  }, [mounted, $logged]);

  const act = async (id: number, fn: (id: number) => Promise<unknown>) => {
    setBusy(id);
    setError(null);
    try {
      await fn(id);
      setItems((prev) => (prev ?? []).filter((i) => i.id !== id));
      getOpinionTotals().then(setTotals).catch(() => undefined);
    } catch {
      setError('No se pudo guardar. Probá de nuevo.');
    } finally {
      setBusy(null);
    }
  };

  if (!mounted) return null;
  if (!$logged) {
    return <button type="button" onClick={openLoginModal} className={`${btn} mt-6 bg-[#EB5E29] text-white`}>Entrar con mi cuenta</button>;
  }
  return (
    <div className="mt-6 space-y-4">
      {totals && (
        <p className="text-sm text-neutral-600">
          Para revisar: {totals.pending} · Publicadas: {totals.approved} · Descartadas: {totals.rejected}
        </p>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {!items && !error && <p className="text-neutral-500">Cargando…</p>}
      {items?.length === 0 && <p className="text-neutral-600">No hay opiniones para revisar.</p>}
      {items?.map((o) => (
        <article key={o.id} className="rounded-2xl border border-neutral-200 bg-white p-5">
          <p className="text-sm font-semibold text-[#EB5E29]">{o.subject_name} · Cátedra {o.professor}</p>
          {o.career_name && <p className="text-xs text-neutral-500">{o.career_name}</p>}
          <p className="mt-3 whitespace-pre-line break-words text-neutral-800">{o.description}</p>
          <div className="mt-4 flex gap-3">
            <button type="button" disabled={busy === o.id} onClick={() => act(o.id, approveOpinion)} className={`${btn} bg-[#EB5E29] text-white`}>Publicar</button>
            <button type="button" disabled={busy === o.id} onClick={() => act(o.id, rejectOpinion)} className={`${btn} border border-neutral-300 text-neutral-700`}>Descartar</button>
          </div>
        </article>
      ))}
    </div>
  );
};

export default RevisarView;
