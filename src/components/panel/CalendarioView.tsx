import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { currentUser } from "@/stores/authStore";
import { getUserSubjectCategories } from "@/services/subject.service";
import Api from "@/services";

// ── Types ─────────────────────────────────────────────────────────────────────

type CalEvent = {
  id: number;
  title: string;
  event_type: string;
  start_date: string;
  end_date: string | null;
  description: string | null;
  source: "academic" | "personal";
  subject_id: number | null;
  event_time: string | null;
};

type Subject = { id: number; name: string };

type FormState = {
  editingId: number | null;
  title: string;
  type: string;
  event_date: string;
  event_time: string;
  subject_id: number | "";
  notes: string;
};

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_OPTIONS = [
  { key: "parcial", label: "Parcial", emoji: "📝" },
  { key: "tp", label: "TP", emoji: "📚" },
  { key: "final", label: "Final", emoji: "🎓" },
  { key: "estudio", label: "Estudio", emoji: "📖" },
  { key: "cursada", label: "Cursada", emoji: "🏫" },
  { key: "otro", label: "Otro", emoji: "📌" },
] as const;

const EVENT_LABELS: Record<string, string> = {
  parcial: "Parcial",
  tp: "TP",
  final: "Final",
  estudio: "Estudio",
  cursada: "Cursada",
  otro: "Otro",
  inscripcion: "Inscripción",
  inscripciones: "Inscripciones",
  examenes: "Exámenes",
  examen: "Examen",
  fin_de_cursada: "Fin de cursada",
  inicio_de_cursada: "Inicio de cursada",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function relativeLabel(dateStr: string): string | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const days = Math.round((date.getTime() - today.getTime()) / 86400000);
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  if (days > 1 && days <= 60) return `En ${days} días`;
  return null;
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
  });
}

function formatTime(t: string | null): string {
  if (!t) return "";
  return t.slice(0, 5);
}

function eventLabel(type: string): string {
  return EVENT_LABELS[type.toLowerCase()] ?? "Evento";
}

function emptyForm(): FormState {
  return {
    editingId: null,
    title: "",
    type: "parcial",
    event_date: todayStr(),
    event_time: "",
    subject_id: "",
    notes: "",
  };
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function CalendarioView() {
  const $user = useStore(currentUser);

  const [events, setEvents] = useState<CalEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const facultyId: number | null =
    $user?.faculty_id ?? ($user?.career as any)?.faculty?.id ?? null;

  // ── Fetch events ─────────────────────────────────────────────────────────

  async function loadEvents() {
    if (!facultyId) return;
    setLoading(true);
    try {
      const data = await Api.get<CalEvent[]>(
        `/academic-events/${facultyId}?from=${todayStr()}`
      );
      setEvents(Array.isArray(data) ? data : []);
    } catch {}
    setLoading(false);
  }

  useEffect(() => {
    if (!$user?.id || !facultyId) {
      setLoading(false);
      return;
    }
    loadEvents();

    if ($user.career_id) {
      getUserSubjectCategories($user.career_id)
        .then((cats) =>
          setSubjects(
            cats
              .flatMap((c) => c.subject)
              .filter((s) => s.userSubject?.status === "in_progress")
              .map((s) => ({ id: s.id, name: s.name }))
          )
        )
        .catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [$user?.id, facultyId]);

  // ── Form actions ──────────────────────────────────────────────────────────

  function openCreate() {
    setForm(emptyForm());
  }

  function openEdit(ev: CalEvent) {
    setForm({
      editingId: ev.id,
      title: ev.title,
      type: ev.event_type,
      event_date: ev.start_date,
      event_time: formatTime(ev.event_time),
      subject_id: ev.subject_id ?? "",
      notes: ev.description ?? "",
    });
  }

  async function saveForm() {
    if (!form || saving || !form.title.trim() || !form.event_date) return;

    const body: Record<string, unknown> = {
      title: form.title.trim(),
      type: form.type,
      event_date: form.event_date,
    };
    if (form.event_time) body.event_time = form.event_time;
    if (form.subject_id !== "") body.subject_id = form.subject_id;
    if (form.notes.trim()) body.notes = form.notes.trim();

    setSaving(true);
    try {
      if (form.editingId !== null) {
        await Api.put(`/user-events/${form.editingId}`, body);
      } else {
        await Api.post("/user-events", body);
      }
      setForm(null);
      await loadEvents();
    } catch {}
    setSaving(false);
  }

  async function deleteEvent(id: number) {
    if (!window.confirm("¿Eliminar este evento?")) return;
    setDeletingId(id);
    try {
      await Api.delete(`/user-events/${id}`);
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch {}
    setDeletingId(null);
  }

  // ── Auth guard ────────────────────────────────────────────────────────────

  if (!$user) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
      </div>
    );
  }

  // ── No faculty ────────────────────────────────────────────────────────────

  if (!facultyId) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">
        No se pudo determinar tu facultad. Completá tu perfil para ver el
        calendario.
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">

      {/* ── Timeline ──────────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0">
        {/* Mobile "Agregar" button */}
        <button
          onClick={openCreate}
          className="lg:hidden mb-4 flex items-center gap-2 bg-[#EB5E29] hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
          Agregar fecha
        </button>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-neutral-900">
              No hay eventos próximos.
            </p>
            <p className="text-sm text-neutral-500 mt-1">
              Agregá parciales, finales o sesiones de estudio.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {events.map((ev) => {
              const isPersonal = ev.source === "personal";
              const railColor = isPersonal
                ? "border-[#185FA5]"
                : "border-[#EB5E29]";
              const badgeBg = isPersonal
                ? "bg-blue-50 text-blue-700"
                : "bg-orange-50 text-[#EB5E29]";
              const rel = relativeLabel(ev.start_date);

              return (
                <div
                  key={`${ev.source}-${ev.id}`}
                  className={`flex gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-4 border-l-4 ${railColor} hover:border-neutral-300 transition-colors`}
                >
                  <div className="flex-1 min-w-0">
                    {/* Type badge + relative label */}
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${badgeBg}`}
                      >
                        {eventLabel(ev.event_type)}
                      </span>
                      {rel && (
                        <span className="text-[11px] font-medium text-neutral-500">
                          {rel}
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <p className="text-sm font-semibold text-neutral-900 leading-snug">
                      {ev.title}
                    </p>

                    {/* Date + time */}
                    <p className="text-xs text-neutral-400 mt-1">
                      {formatDate(ev.start_date)}
                      {ev.end_date && ev.end_date !== ev.start_date && (
                        <> – {formatDate(ev.end_date)}</>
                      )}
                      {ev.event_time && (
                        <> · {formatTime(ev.event_time)}</>
                      )}
                    </p>

                    {/* Description / notes */}
                    {ev.description && (
                      <p className="text-xs text-neutral-500 mt-1 line-clamp-2">
                        {ev.description}
                      </p>
                    )}
                  </div>

                  {/* Actions — only for personal events */}
                  {isPersonal && (
                    <div className="flex items-start gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(ev)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-[#EB5E29] hover:bg-orange-50 transition-colors"
                        title="Editar"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteEvent(ev.id)}
                        disabled={deletingId === ev.id}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Form panel (desktop: sticky right column) ──────────────────── */}
      <div
        className={[
          "w-full lg:w-[340px] lg:shrink-0 lg:sticky lg:top-8",
          form ? "block" : "hidden lg:block",
        ].join(" ")}
      >
        {form ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-bold text-neutral-900 mb-4">
              {form.editingId ? "Editar evento" : "Agregar fecha"}
            </h2>

            {/* Title */}
            <label className="block mb-3">
              <span className="text-xs font-semibold text-neutral-600 mb-1 block">
                Título *
              </span>
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((f) => f && { ...f, title: e.target.value })
                }
                placeholder="Ej: Parcial Álgebra"
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition"
              />
            </label>

            {/* Type chips */}
            <div className="mb-3">
              <span className="text-xs font-semibold text-neutral-600 mb-1.5 block">
                Tipo *
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TYPE_OPTIONS.map(({ key, label, emoji }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setForm((f) => f && { ...f, type: key })
                    }
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                      form.type === key
                        ? "bg-orange-100 border-[#EB5E29] text-[#EB5E29]"
                        : "border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    {emoji} {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Subject */}
            {subjects.length > 0 && (
              <label className="block mb-3">
                <span className="text-xs font-semibold text-neutral-600 mb-1 block">
                  Materia (opcional)
                </span>
                <select
                  value={form.subject_id}
                  onChange={(e) =>
                    setForm(
                      (f) =>
                        f && {
                          ...f,
                          subject_id:
                            e.target.value === ""
                              ? ""
                              : Number(e.target.value),
                        }
                    )
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition appearance-none"
                >
                  <option value="">— Sin materia —</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* Date + Time */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <label>
                <span className="text-xs font-semibold text-neutral-600 mb-1 block">
                  Fecha *
                </span>
                <input
                  type="date"
                  value={form.event_date}
                  onChange={(e) =>
                    setForm((f) => f && { ...f, event_date: e.target.value })
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition"
                />
              </label>
              <label>
                <span className="text-xs font-semibold text-neutral-600 mb-1 block">
                  Hora (opcional)
                </span>
                <input
                  type="time"
                  value={form.event_time}
                  onChange={(e) =>
                    setForm((f) => f && { ...f, event_time: e.target.value })
                  }
                  className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition"
                />
              </label>
            </div>

            {/* Notes */}
            <label className="block mb-4">
              <span className="text-xs font-semibold text-neutral-600 mb-1 block">
                Notas (opcional)
              </span>
              <textarea
                value={form.notes}
                onChange={(e) =>
                  setForm((f) => f && { ...f, notes: e.target.value })
                }
                rows={2}
                placeholder="Cualquier detalle adicional…"
                className="w-full resize-none rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-[#EB5E29] transition"
              />
            </label>

            {/* Buttons */}
            <div className="flex gap-2">
              <button
                onClick={saveForm}
                disabled={saving || !form.title.trim() || !form.event_date}
                className="flex-1 bg-[#EB5E29] hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold py-2 rounded-xl transition-colors"
              >
                {saving ? "Guardando…" : "Guardar"}
              </button>
              <button
                onClick={() => setForm(null)}
                disabled={saving}
                className="flex-1 border border-neutral-200 text-sm font-medium text-neutral-600 py-2 rounded-xl hover:bg-neutral-50 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          /* Prompt to add — only shown on desktop when no form */
          <div className="rounded-xl border border-dashed border-neutral-300 p-6 text-center">
            <p className="text-sm text-neutral-500 mb-3">
              Agregá parciales, finales y otras fechas importantes.
            </p>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 mx-auto bg-[#EB5E29] hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
            >
              <Plus className="w-4 h-4" />
              Agregar fecha
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
