import React, { useState } from 'react';
import { sendGuestOpinion } from '@/services/guest-opinion.service';
import { trackOpinionSent } from '@/lib/conversions';
import { unlockOpinions } from '@/lib/opinion-test';
import { MIN_WORDS, textProblem, wordCount } from '@/lib/opinion-text';

interface SubjectOption {
  id: number;
  name: string;
  chairs: string[];
}
interface Props {
  subjects: SubjectOption[];
  source: string;
  /** Página de opiniones de la que vino, para volver con todo destapado. */
  backTo?: string | null;
}

const OTHER = '__otra__';
const NOT_CLEAR = 'No se entiende bien. ¿Lo contás con tus palabras?';
const input =
  'w-full rounded-xl border border-neutral-200 bg-white px-4 py-3.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-[#EB5E29] focus:outline-none';
const label = 'mb-1.5 block text-sm font-medium text-neutral-700';
const card = 'mt-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-7';
const primary =
  'block w-full rounded-xl bg-[#EB5E29] py-4 text-center text-base font-semibold text-white transition-colors hover:bg-[#D85A30] disabled:opacity-60';

const OpinarView: React.FC<Props> = ({ subjects, source, backTo }) => {
  const [subjectId, setSubjectId] = useState('');
  const [chair, setChair] = useState('');
  const [otherChair, setOtherChair] = useState('');
  const [text, setText] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const subject = subjects.find((s) => String(s.id) === subjectId);
  const mustTypeChair = !!subject && (subject.chairs.length === 0 || chair === OTHER);
  const professor = (mustTypeChair ? otherChair : chair).trim();

  const missing = Math.max(0, MIN_WORDS - wordCount(text));

  const problem = (): string | null => {
    if (!subject) return 'Falta elegir la materia';
    if (professor.length < 2) return 'Falta la cátedra';
    const issue = textProblem(text);
    if (issue === 'corta') return 'Contá un poco más, con dos o tres frases alcanza';
    if (issue) return NOT_CLEAR;
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const p = problem();
    setError(p);
    if (p) return;
    setSending(true);
    try {
      await sendGuestOpinion({ subject_id: subject!.id, professor, description: text.trim(), source, website });
      unlockOpinions();
      trackOpinionSent(subject!.id, false);
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.response?.status === 429
        ? 'Mandaste varias seguidas. Probá de nuevo en un rato.'
        : err?.response?.data?.message === 'no_se_entiende' ? NOT_CLEAR
        : 'No se pudo mandar. Lo que escribiste sigue acá, probá de nuevo.');
    } finally {
      setSending(false);
    }
  };

  const again = () => {
    setSubjectId(''); setChair(''); setOtherChair(''); setText(''); setError(null); setDone(false);
  };

  if (done) {
    return (
      <div className={`${card} text-center`}>
        <h2 className="text-2xl font-bold text-neutral-900">Gracias por contarlo</h2>
        <p className="mt-2 text-neutral-600">La leemos antes de publicarla. Sale sin tu nombre.</p>
        {backTo ? (
          <a href={backTo} className={`${primary} mt-6`}>Ver todas las opiniones</a>
        ) : (
          <button type="button" onClick={again} className={`${primary} mt-6`}>Opinar de otra cátedra</button>
        )}
        {backTo && (
          <button type="button" onClick={again} className="mt-4 text-sm font-semibold text-[#EB5E29] hover:underline">
            Opinar de otra cátedra
          </button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={`${card} space-y-4`}>
      <div>
        <label htmlFor="op-subject" className={label}>Materia que cursaste</label>
        <select id="op-subject" value={subjectId} className={input}
          onChange={(e) => { setSubjectId(e.target.value); setChair(''); setOtherChair(''); setError(null); }}>
          <option value="">Elegí la materia</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      {subject && subject.chairs.length > 0 && (
        <div>
          <label htmlFor="op-chair" className={label}>Cátedra</label>
          <select id="op-chair" value={chair} className={input}
            onChange={(e) => { setChair(e.target.value); setError(null); }}>
            <option value="">Elegí la cátedra</option>
            {subject.chairs.map((c) => <option key={c} value={c}>{c}</option>)}
            <option value={OTHER}>Es otra</option>
          </select>
        </div>
      )}
      {mustTypeChair && (
        <div>
          <label htmlFor="op-other" className={label}>¿De quién es la cátedra?</label>
          <input id="op-other" value={otherChair} maxLength={80} placeholder="Apellido del titular" className={input}
            onChange={(e) => { setOtherChair(e.target.value); setError(null); }} />
        </div>
      )}
      <div>
        <label htmlFor="op-text" className="mb-1 block text-base font-semibold text-neutral-900">
          ¿Qué le contarías a un amigo que se va a anotar?
        </label>
        <div id="op-help" className="mb-3 text-sm text-neutral-600">
          <p>Si no sabés por dónde arrancar:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>¿Cómo son las clases y los docentes?</li>
            <li>¿Cómo corrigen o toman?</li>
            <li>¿Cuánto tiempo te llevó por semana?</li>
            <li>¿Qué te hubiera gustado saber antes?</li>
          </ul>
        </div>
        <textarea id="op-text" value={text} rows={8} maxLength={3000} className={input}
          placeholder="Con tus palabras, como te salga" aria-describedby="op-help op-count"
          onChange={(e) => { setText(e.target.value); setError(null); }} />
        <p id="op-count" className="mt-1.5 text-sm text-neutral-500">
          {missing > 0
            ? (text.trim() ? `Va bien, ${missing === 1 ? 'falta 1 palabra' : `faltan ${missing} palabras`}` : `Mínimo ${MIN_WORDS} palabras`)
            : textProblem(text) ? '' : 'Listo. Si te acordás de algo más, sumalo.'}
        </p>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <input tabIndex={-1} autoComplete="off" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={sending} className={primary}>{sending ? 'Mandando…' : 'Mandar mi opinión'}</button>
      <p className="text-xs text-neutral-500">
        Al mandarla aceptás los <a href="/terminos" target="_blank" className="underline">Términos</a>.
      </p>
    </form>
  );
};

export default OpinarView;
