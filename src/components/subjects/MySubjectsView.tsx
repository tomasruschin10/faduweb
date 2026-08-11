import React, { useEffect, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { Loader2 } from "lucide-react";
import { track } from "@/lib/amplitude";
import { toast } from "sonner";
import { currentUser } from "@/stores/authStore";
import { openLoginModal } from "@/stores/modalStore";
import {
  getUserSubjectCategories,
  createUserSubject,
  deleteUserSubject,
  updateUserSubjectScore,
  updateUserSubjectStatus,
  updateUserSubjectChair,
  type UserSubjectCategory,
  type SubjectWithUserData,
} from "@/services/subject.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// ── ScoreEditor ──────────────────────────────────────────────────────────────

type ScoreEditorProps = {
  userSubjectId: number;
  initialScore: number;
  disabled?: boolean;
  onSaved: (newScore: number) => void;
};

function ScoreEditor({ userSubjectId, initialScore, disabled, onSaved }: ScoreEditorProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialScore > 0 ? String(initialScore) : "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    if (disabled) return;
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const commit = async () => {
    const n = Number(value);
    if (value.trim() === "" || !Number.isInteger(n) || n < 1 || n > 10) {
      setValue(initialScore > 0 ? String(initialScore) : "");
      setEditing(false);
      return;
    }
    if (n === initialScore) { setEditing(false); return; }
    setSaving(true);
    const prev = value;
    try {
      await updateUserSubjectScore(userSubjectId, n);
      track('Nota guardada (NoteEntry)', { score: n });
      setEditing(false);
      onSaved(n);
    } catch {
      setValue(prev);
      setEditing(false);
      toast.error("No se pudo guardar la nota", {
        description: "Revisá tu conexión e intentá de nuevo.",
        position: "top-center",
        duration: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="number" min={1} max={10} step={1}
        value={value} disabled={saving}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); commit(); }
          if (e.key === "Escape") { setValue(initialScore > 0 ? String(initialScore) : ""); setEditing(false); }
        }}
        className="w-10 rounded border border-[#EB5E29] bg-white px-1 py-0.5 text-center text-sm font-semibold text-neutral-900 focus:outline-none disabled:opacity-50"
        autoFocus
      />
    );
  }

  return (
    <button
      onClick={startEdit}
      disabled={disabled}
      title="Click para editar la nota"
      className="w-10 rounded px-1 py-0.5 text-center text-sm font-semibold text-neutral-700 hover:bg-neutral-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {initialScore > 0 ? initialScore : <span className="text-neutral-400">–</span>}
    </button>
  );
}

// ── ChairEditor ──────────────────────────────────────────────────────────────

type ChairEditorProps = {
  userSubjectId: number;
  initialChair: string;
  disabled?: boolean;
  onSaved: (newChair: string) => void;
};

function ChairEditor({ userSubjectId, initialChair, disabled, onSaved }: ChairEditorProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialChair ?? "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    if (disabled) return;
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const commit = async () => {
    const trimmed = value.trim();
    if (trimmed === (initialChair ?? "").trim()) { setEditing(false); return; }
    setSaving(true);
    try {
      await updateUserSubjectChair(userSubjectId, trimmed);
      setEditing(false);
      onSaved(trimmed);
    } catch {
      setValue(initialChair ?? "");
      setEditing(false);
      toast.error("No se pudo guardar la cátedra", {
        description: "Revisá tu conexión e intentá de nuevo.",
        position: "top-center",
        duration: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={value}
        disabled={saving}
        placeholder="Cátedra..."
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); commit(); }
          if (e.key === "Escape") { setValue(initialChair ?? ""); setEditing(false); }
        }}
        className="w-36 rounded border border-[#EB5E29] bg-white px-2 py-0.5 text-xs text-neutral-900 focus:outline-none disabled:opacity-50"
        autoFocus
      />
    );
  }

  return (
    <button
      onClick={startEdit}
      disabled={disabled}
      title="Click para editar la cátedra"
      className="max-w-[9rem] truncate rounded px-1 py-0.5 text-left text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {initialChair?.trim() ? initialChair : <span className="italic">Cátedra</span>}
    </button>
  );
}

// ── Main view ────────────────────────────────────────────────────────────────

export default function MySubjectsView() {
  const $user = useStore(currentUser);
  const [categories, setCategories] = useState<UserSubjectCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<Set<number>>(new Set());

  const setBusyFor = (id: number) =>
    setBusy((prev) => new Set(prev).add(id));
  const clearBusyFor = (id: number) =>
    setBusy((prev) => { const s = new Set(prev); s.delete(id); return s; });

  const patchSubject = (
    catId: number,
    subjectId: number,
    updater: (prev: SubjectWithUserData) => SubjectWithUserData,
  ) => {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id !== catId
          ? cat
          : { ...cat, subject: cat.subject.map((s) => (s.id !== subjectId ? s : updater(s))) },
      ),
    );
  };

  useEffect(() => {
    if (!$user?.career_id) return;
    const load = async () => {
      try {
        setLoading(true);
        const data = await getUserSubjectCategories($user.career_id);
        setCategories(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [$user?.career_id]);

  // ── action handlers ────────────────────────────────────────────────────────

  const handleMark = async (catId: number, s: SubjectWithUserData) => {
    setBusyFor(s.id);
    try {
      const us = await createUserSubject($user!.id, s.id);
      patchSubject(catId, s.id, (prev) => ({ ...prev, userSubject: us }));
      track('Cursando materia agregada', { subject_id: s.id, subject_name: s.name });
    } catch {
      toast.error("No se pudo marcar la materia", {
        description: "Revisá tu conexión e intentá de nuevo.",
        position: "top-center",
        duration: 3000,
      });
    } finally {
      clearBusyFor(s.id);
    }
  };

  const handleUnmark = async (catId: number, s: SubjectWithUserData) => {
    if (!window.confirm(`¿Desmarcar "${s.name}"? Se eliminará el registro.`)) return;
    const prevUs = s.userSubject!;
    patchSubject(catId, s.id, (prev) => ({ ...prev, userSubject: null }));
    setBusyFor(s.id);
    try {
      await deleteUserSubject(prevUs.id);
    } catch {
      patchSubject(catId, s.id, (prev) => ({ ...prev, userSubject: prevUs }));
      toast.error("No se pudo desmarcar la materia", {
        description: "Revisá tu conexión e intentá de nuevo.",
        position: "top-center",
        duration: 3000,
      });
    } finally {
      clearBusyFor(s.id);
    }
  };

  const handleDeleteNote = async (catId: number, s: SubjectWithUserData) => {
    if (
      !window.confirm(
        `¿Eliminar la nota de "${s.name}"? También se eliminará el registro de la materia.`,
      )
    )
      return;
    const prevUs = s.userSubject!;
    patchSubject(catId, s.id, (prev) => ({ ...prev, userSubject: null }));
    setBusyFor(s.id);
    try {
      await deleteUserSubject(prevUs.id);
    } catch {
      patchSubject(catId, s.id, (prev) => ({ ...prev, userSubject: prevUs }));
      toast.error("No se pudo eliminar la nota", {
        description: "Revisá tu conexión e intentá de nuevo.",
        position: "top-center",
        duration: 3000,
      });
    } finally {
      clearBusyFor(s.id);
    }
  };

  const handleToggleRegular = async (catId: number, s: SubjectWithUserData) => {
    const us = s.userSubject!;
    const newStatus = us.status === "regular" ? "in_progress" : "regular";
    const prevUs = { ...us };
    patchSubject(catId, s.id, (prev) => ({
      ...prev,
      userSubject: { ...prev.userSubject!, status: newStatus },
    }));
    setBusyFor(s.id);
    try {
      await updateUserSubjectStatus(us.id, newStatus);
    } catch {
      patchSubject(catId, s.id, (prev) => ({ ...prev, userSubject: prevUs }));
      toast.error("No se pudo actualizar el estado", {
        description: "Revisá tu conexión e intentá de nuevo.",
        position: "top-center",
        duration: 3000,
      });
    } finally {
      clearBusyFor(s.id);
    }
  };

  const handleScoreSaved = (catId: number, subjectId: number, newScore: number) => {
    patchSubject(catId, subjectId, (sub) => ({
      ...sub,
      userSubject: {
        ...sub.userSubject!,
        score: newScore,
        status: newScore > 0 ? "approved" : sub.userSubject!.status,
      },
    }));
  };

  const handleChairSaved = (catId: number, subjectId: number, newChair: string) => {
    patchSubject(catId, subjectId, (sub) => ({
      ...sub,
      userSubject: { ...sub.userSubject!, chair: newChair },
    }));
  };

  // ── early returns ──────────────────────────────────────────────────────────

  if (!$user) {
    return (
      <div className="flex flex-col items-center gap-5 py-16">
        <p className="text-sm text-muted-foreground text-center">
          Iniciá sesión para ver tus materias.
        </p>
        <Button onClick={openLoginModal}>Iniciar sesión</Button>
      </div>
    );
  }

  // ── stats ──────────────────────────────────────────────────────────────────

  const enrolled = categories.flatMap((cat) =>
    cat.subject.filter((s) => s.userSubject !== null),
  );
  const withScore = enrolled.filter((s) => (s.userSubject?.score ?? 0) > 0);
  const promedio =
    withScore.length > 0
      ? (
          withScore.reduce((sum, s) => sum + (s.userSubject?.score ?? 0), 0) / withScore.length
        ).toFixed(1)
      : null;
  const approvedCount = enrolled.filter(
    (s) => s.userSubject?.status === "approved" || (s.userSubject?.score ?? 0) > 0,
  ).length;
  const inProgressCount = enrolled.filter(
    (s) =>
      (s.userSubject?.status === "in_progress" || s.userSubject?.status === "regular") &&
      (s.userSubject?.score ?? 0) === 0,
  ).length;

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div className="container mx-auto p-4">
      {loading && categories.length === 0 ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {enrolled.length > 0 && (
            <div className="flex gap-8 mb-8 max-w-2xl mx-auto">
              {promedio && (
                <div className="text-center">
                  <p className="text-3xl font-bold text-[#EB5E29]">{promedio}</p>
                  <p className="text-xs text-muted-foreground mt-1">Promedio</p>
                </div>
              )}
              <div className="text-center">
                <p className="text-3xl font-bold text-neutral-900">{approvedCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Aprobadas</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-neutral-900">{inProgressCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Cursando</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 max-w-2xl mx-auto">
            {categories.map((cat) => {
              const catEnrolled = cat.subject.filter((s) => s.userSubject !== null);
              const catUnenrolled = cat.subject.filter((s) => s.userSubject === null);
              if (catEnrolled.length === 0 && catUnenrolled.length === 0) return null;

              return (
                <Card key={cat.id}>
                  <CardHeader>
                    <CardTitle className="text-base">{cat.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">

                    {/* ── enrolled subjects ── */}
                    {catEnrolled.map((s) => {
                      const us = s.userSubject!;
                      const isApproved = us.status === "approved" || us.score > 0;
                      const isRegular = !isApproved && us.status === "regular";
                      const isBusy = busy.has(s.id);

                      return (
                        <div key={s.id} className="flex flex-col gap-1">
                          {/* row 1: name · score · badge */}
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-neutral-800 flex-1 min-w-0 truncate">
                              {s.name}
                            </span>
                            <ScoreEditor
                              userSubjectId={us.id}
                              initialScore={us.score}
                              disabled={isBusy}
                              onSaved={(n) => handleScoreSaved(cat.id, s.id, n)}
                            />
                            <Badge
                              variant="secondary"
                              className={
                                isApproved
                                  ? "bg-green-100 text-green-800 border-green-200 shrink-0"
                                  : isRegular
                                    ? "bg-blue-100 text-blue-800 border-blue-200 shrink-0"
                                    : "bg-orange-100 text-orange-800 border-orange-200 shrink-0"
                              }
                            >
                              {isApproved ? "Aprobada" : isRegular ? "Regular" : "Cursando"}
                            </Badge>
                          </div>

                          {/* row 2: chair · actions */}
                          <div className="flex items-center gap-2">
                            <ChairEditor
                              userSubjectId={us.id}
                              initialChair={us.chair ?? ""}
                              disabled={isBusy}
                              onSaved={(c) => handleChairSaved(cat.id, s.id, c)}
                            />
                            <div className="flex-1" />
                            {isApproved ? (
                              <button
                                disabled={isBusy}
                                onClick={() => handleDeleteNote(cat.id, s)}
                                className="text-xs text-red-500 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                              >
                                Eliminar nota
                              </button>
                            ) : (
                              <>
                                <button
                                  disabled={isBusy}
                                  onClick={() => handleToggleRegular(cat.id, s)}
                                  className="text-xs text-neutral-500 hover:text-neutral-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >
                                  {isRegular ? "Dejar de regular" : "Marcar regular"}
                                </button>
                                <span className="text-neutral-300 text-xs">·</span>
                                <button
                                  disabled={isBusy}
                                  onClick={() => handleUnmark(cat.id, s)}
                                  className="text-xs text-red-500 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >
                                  Desmarcar
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* ── divider ── */}
                    {catEnrolled.length > 0 && catUnenrolled.length > 0 && (
                      <hr className="border-neutral-100" />
                    )}

                    {/* ── unenrolled subjects ── */}
                    {catUnenrolled.map((s) => {
                      const isBusy = busy.has(s.id);
                      return (
                        <div key={s.id} className="flex items-center gap-2">
                          <span className="text-sm text-neutral-400 flex-1 min-w-0 truncate">
                            {s.name}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => handleMark(cat.id, s)}
                            className="shrink-0 h-7 text-xs"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              "Cursando"
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {categories.length === 0 && !loading && (
            <p className="text-center text-sm text-muted-foreground">
              No se encontraron materias para tu carrera.
            </p>
          )}
        </>
      )}
    </div>
  );
}
