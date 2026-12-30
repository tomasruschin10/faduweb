import React, { useEffect, useRef, useState } from "react";
import Api from "@/services";
import { Sparkles } from "lucide-react";

type Turn = { q: string; a: string };

const EJEMPLOS = [
  "¿Qué puedo cursar?",
  "¿Qué me conviene el cuatri que viene?",
  "¿Con quién puedo estudiar?",
];

/**
 * Asistente ad-hoc del alumno logueado. Habla con el endpoint autenticado /ai/chat,
 * que razona sobre la data de este alumno (carrera, aprobadas, habilitadas, compañeros).
 */
export default function PanelAsistente() {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, loading]);

  async function ask(raw: string) {
    const message = raw.trim();
    if (!message || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await Api.post<{ text: string; remaining?: number }>("/ai/chat", { message });
      setTurns((p) => [...p, { q: message, a: res?.text ?? "Sin respuesta." }]);
      if (typeof res?.remaining === "number") setRemaining(res.remaining);
      setInput("");
    } catch (e: any) {
      const code = e?.response?.data?.error;
      if (e?.response?.status === 429 || code === "NO_QUESTIONS_LEFT") {
        setError("Llegaste al límite de preguntas por hoy. Volvé mañana.");
      } else {
        setError("No pude conectar con el asistente. Probá de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl bg-[#2A2320] p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-[#EB5E29] flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <p className="text-[11px] font-bold text-[#EB5E29] tracking-wide">
          PREGUNTALE A MUY
        </p>
      </div>

      {turns.length > 0 && (
        <div className="space-y-3 mb-3 max-h-80 overflow-y-auto pr-1">
          {turns.map((t, i) => (
            <div key={i} className="space-y-1.5">
              <p className="text-sm text-neutral-300">
                <span className="text-white font-medium">Vos:</span> {t.q}
              </p>
              <p className="whitespace-pre-line text-sm text-white leading-snug bg-white/5 rounded-lg px-3 py-2">
                {t.a}
              </p>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}

      {turns.length === 0 && !loading && (
        <div className="flex flex-wrap gap-2 mb-3">
          {EJEMPLOS.map((ej) => (
            <button
              key={ej}
              type="button"
              onClick={() => ask(ej)}
              className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-neutral-200 hover:border-[#EB5E29] hover:text-white transition-colors"
            >
              {ej}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-red-300 mb-2">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, 300))}
          placeholder="Preguntale sobre tu carrera..."
          disabled={loading}
          className="flex-1 min-w-0 rounded-lg bg-white/10 px-3 py-2 text-sm text-white placeholder:text-neutral-400 outline-none focus:ring-2 focus:ring-[#EB5E29]/40 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="rounded-lg bg-[#EB5E29] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D85A30] active:scale-95 transition disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "..." : "Preguntar"}
        </button>
      </form>

      {remaining !== null && (
        <p className="text-[11px] text-neutral-400 mt-2">Te quedan {remaining} preguntas hoy.</p>
      )}
    </div>
  );
}
