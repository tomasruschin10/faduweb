import React, { useEffect, useState } from "react";

const MAX_CHARS = 500;
const API_URL = "https://api.masfadu.com/ai/chat-public";

interface Props {
  subjectId: number;
  subjectName: string;
}

function errorMessage(status: number, body: any): string {
  if (status === 429) {
    if (body?.error === "DAILY_LIMIT_REACHED") {
      return "El chat alcanzó su límite diario. Volvé mañana.";
    }
    return "Hiciste muchas preguntas. Probá de nuevo más tarde.";
  }
  if (status === 400) {
    return "El mensaje no es válido. Revisá que no esté vacío o sea muy largo.";
  }
  return "Hubo un error al conectar con la IA. Intentá de nuevo.";
}

const AiChatWidgetInner: React.FC<Props> = ({ subjectId, subjectName }) => {
  const [collapsed, setCollapsed] = useState(true);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const charsLeft = MAX_CHARS - input.length;

  // Preguntas rápidas: un tap manda la pregunta ya armada sobre esta materia.
  const quickQuestions: { label: string; message: string }[] = [
    { label: "¿Qué cátedra me conviene?", message: `¿Qué cátedra de ${subjectName} me conviene?` },
    { label: "¿Qué tan difícil es?", message: `¿Qué tan difícil es ${subjectName}?` },
    { label: "¿Qué correlativas tiene?", message: `¿Qué correlativas tiene ${subjectName}?` },
  ];

  const ask = async (rawMessage: string) => {
    const message = rawMessage.trim();
    if (!message || loading) return;

    setLoading(true);
    setAnswer(null);
    setError(null);
    setLastQuestion(message);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, subjectId, subjectName }),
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

      setAnswer(body?.text ?? "Sin respuesta.");
      setInput("");
      // TODO(amplitude): track "ai_chat_question_sent" — props: { subjectId, result: "ok" }
      // Amplitude not yet installed in faduweb. Add when @amplitude/analytics-browser is set up.
    } catch {
      setError("Hubo un error al conectar con la IA. Revisá tu conexión e intentá de nuevo.");
      // TODO(amplitude): track "ai_chat_question_sent" — props: { subjectId, result: "error" }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  if (collapsed) {
    return (
      <button
        onClick={() => {
          setCollapsed(false);
          // TODO(amplitude): track "ai_chat_opened" — props: { subjectId }
          // Amplitude not yet installed in faduweb. Add when @amplitude/analytics-browser is set up.
        }}
        className="inline-flex items-center gap-2 rounded-xl border border-[#EB5E29]/30 bg-[#EB5E29]/5 px-5 py-3 text-sm font-semibold text-[#EB5E29] transition hover:bg-[#EB5E29]/10 active:scale-95"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        Preguntá a la IA sobre {subjectName}
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#EB5E29"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span className="text-sm font-semibold text-neutral-900">
            Preguntá a la IA sobre {subjectName}
          </span>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="rounded-md p-1 text-neutral-400 transition hover:text-neutral-600"
          aria-label="Cerrar"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Last Q&A */}
      {lastQuestion && answer && (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
            <span className="font-medium text-neutral-900">Vos: </span>
            {lastQuestion}
          </div>
          <div className="rounded-xl bg-[#EB5E29]/5 px-4 py-3 text-sm text-neutral-800 leading-relaxed">
            <span className="font-medium text-[#EB5E29]">IA: </span>
            {answer}
          </div>
          {/* CTA post-respuesta */}
          <div className="rounded-xl border border-neutral-100 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
            ¿Querés ver todas las opiniones de {subjectName}?{" "}
            <a
              href="/download"
              className="font-semibold text-[#EB5E29] hover:underline"
              onClick={() => {
                // TODO(amplitude): track "ai_chat_cta_app_clicked" — props: { subjectId }
                // Amplitude not yet installed in faduweb. Add when @amplitude/analytics-browser is set up.
              }}
            >
              Descargá Muy App
            </a>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Preguntas rápidas */}
      <div className="mt-4 flex flex-wrap gap-2">
        {quickQuestions.map((q) => (
          <button
            key={q.label}
            type="button"
            disabled={loading}
            onClick={() => void ask(q.message)}
            className="rounded-full border border-[#EB5E29]/30 bg-[#EB5E29]/5 px-3 py-1.5 text-xs font-medium text-[#EB5E29] transition hover:bg-[#EB5E29]/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
            placeholder={`Preguntá algo sobre ${subjectName}...`}
            rows={3}
            disabled={loading}
            className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-[#EB5E29]/50 focus:ring-2 focus:ring-[#EB5E29]/20 disabled:opacity-50"
          />
          <span
            className={`absolute bottom-2 right-3 text-xs tabular-nums ${
              charsLeft <= 50 ? "text-red-400" : "text-neutral-400"
            }`}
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
              <svg
                className="mr-2 h-4 w-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 12 0 12 12H4z"
                />
              </svg>
              Consultando...
            </>
          ) : (
            "Preguntar"
          )}
        </button>
        <p className="text-center text-xs text-neutral-400">
          Las respuestas son orientativas. Podés hacer una pregunta por vez.
        </p>
      </form>
    </div>
  );
};

// Mounted-gate: prevents SSR/nanostore mismatch (renders nothing on server)
const AiChatWidget: React.FC<Props> = (props) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;
  return <AiChatWidgetInner {...props} />;
};

export default AiChatWidget;
