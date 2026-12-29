import React, { useEffect, useRef, useState } from "react";

const MAX_CHARS = 500;
const API_URL = "https://api.masfadu.com/ai/chat-public";

const EJEMPLOS = [
  "¿Cómo funciona el CBC?",
  "¿Cómo me anoto en la UBA?",
  "¿Qué es UBA XXI?",
  "¿Cómo elijo bien mis cátedras?",
];

type Turn = { q: string; a: string };

function errorMessage(status: number, body: any): string {
  if (status === 429) {
    if (body?.error === "DAILY_LIMIT_REACHED") {
      return "El asistente alcanzó su límite de consultas por hoy. Volvé mañana.";
    }
    return "Hiciste muchas preguntas seguidas. Probá de nuevo en un rato.";
  }
  if (status === 400) {
    return "El mensaje no es válido. Revisá que no esté vacío ni sea muy largo.";
  }
  return "Hubo un error al conectar con el asistente. Intentá de nuevo.";
}

const AiAsistenteInner: React.FC = () => {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const charsLeft = MAX_CHARS - input.length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, loading]);

  const ask = async (raw: string) => {
    const message = raw.trim();
    if (!message || loading) return;

    setLoading(true);
    setError(null);

    const history = turns
      .flatMap((t) => [
        { role: "user" as const, content: t.q },
        { role: "assistant" as const, content: t.a },
      ])
      .slice(-6);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });

      let body: any = null;
      try {
        body = await res.json();
      } catch {
        // non-JSON response
      }

      if (!res.ok) {
        setError(errorMessage(res.status, body));
        return;
      }

      setTurns((prev) => [...prev, { q: message, a: body?.text ?? "Sin respuesta." }]);
      setInput("");
    } catch {
      setError("Hubo un error al conectar. Revisá tu conexión e intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    ask(input);
  };

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-6">
      {/* Conversación */}
      {turns.length > 0 && (
        <div className="mb-4 space-y-4">
          {turns.map((t, i) => (
            <div key={i} className="space-y-2">
              <div className="rounded-xl bg-neutral-50 px-4 py-3 text-sm text-neutral-700">
                <span className="font-medium text-neutral-900">Vos: </span>
                {t.q}
              </div>
              <div className="whitespace-pre-line rounded-xl bg-[#EB5E29]/5 px-4 py-3 text-sm leading-relaxed text-neutral-800">
                <span className="font-medium text-[#EB5E29]">Muy IA: </span>
                {t.a}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}

      {/* Ejemplos (solo al inicio) */}
      {turns.length === 0 && !loading && (
        <div className="mb-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">Probá preguntando</p>
          <div className="flex flex-wrap gap-2">
            {EJEMPLOS.map((ej) => (
              <button
                key={ej}
                type="button"
                onClick={() => ask(ej)}
                className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-[#EB5E29]/40 hover:text-[#EB5E29]"
              >
                {ej}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
            placeholder="Preguntá lo que quieras sobre la UBA..."
            rows={3}
            disabled={loading}
            className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-[#EB5E29]/50 focus:ring-2 focus:ring-[#EB5E29]/20 disabled:opacity-50"
          />
          <span
            className={`absolute bottom-2 right-3 text-xs tabular-nums ${charsLeft <= 50 ? "text-red-400" : "text-neutral-400"}`}
          >
            {charsLeft}
          </span>
        </div>
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="inline-flex w-full items-center justify-center rounded-xl bg-[#EB5E29] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D85A30] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <svg className="mr-2 h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 12 0 12 12H4z" />
              </svg>
              Pensando...
            </>
          ) : (
            "Preguntar"
          )}
        </button>
        <p className="text-center text-xs text-neutral-400">
          Las respuestas son orientativas y salen de la data de Muy. Una pregunta por vez.
        </p>
      </form>
    </div>
  );
};

// Gate de montaje: evita mismatch SSR (no renderiza nada en el server).
const AiAsistente: React.FC = () => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;
  return <AiAsistenteInner />;
};

export default AiAsistente;
