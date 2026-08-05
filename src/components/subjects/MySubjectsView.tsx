import React, { useEffect, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { currentUser } from "@/stores/authStore";
import { openLoginModal } from "@/stores/modalStore";
import {
  getUserSubjectCategories,
  updateUserSubjectScore,
  type UserSubjectCategory,
} from "@/services/subject.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// ── Inline score editor ─────────────────────────────────────────────────────

type ScoreEditorProps = {
  userSubjectId: number;
  initialScore: number;
  onSaved: (newScore: number) => void;
};

function ScoreEditor({ userSubjectId, initialScore, onSaved }: ScoreEditorProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialScore > 0 ? String(initialScore) : "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const commit = async () => {
    const n = Number(value);
    if (value.trim() === "" || !Number.isInteger(n) || n < 1 || n > 10) {
      // Invalid — revert
      setValue(initialScore > 0 ? String(initialScore) : "");
      setEditing(false);
      return;
    }
    if (n === initialScore) {
      setEditing(false);
      return;
    }
    setSaving(true);
    const prev = value;
    try {
      await updateUserSubjectScore(userSubjectId, n);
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
        type="number"
        min={1}
        max={10}
        step={1}
        value={value}
        disabled={saving}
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
      title="Click para editar la nota"
      className="w-10 rounded px-1 py-0.5 text-center text-sm font-semibold text-neutral-700 hover:bg-neutral-100 transition-colors"
    >
      {initialScore > 0 ? initialScore : <span className="text-neutral-400">–</span>}
    </button>
  );
}

// ── Main view ───────────────────────────────────────────────────────────────

export default function MySubjectsView() {
  const $user = useStore(currentUser);
  const [categories, setCategories] = useState<UserSubjectCategory[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!$user?.career_id) return;

    const load = async () => {
      if (loading) return;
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

  const handleScoreSaved = (catId: number, subjectId: number, newScore: number) => {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id !== catId
          ? cat
          : {
              ...cat,
              subject: cat.subject.map((s) =>
                s.id !== subjectId || !s.userSubject
                  ? s
                  : {
                      ...s,
                      userSubject: {
                        ...s.userSubject,
                        score: newScore,
                        status: newScore > 0 ? "approved" : s.userSubject.status,
                      },
                    },
              ),
            },
      ),
    );
  };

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

  // Solo las materias que el usuario tiene registradas
  const enrolled = categories.flatMap((cat) =>
    cat.subject.filter((s) => s.userSubject !== null)
  );

  // Promedio: solo materias con nota > 0
  const withScore = enrolled.filter((s) => (s.userSubject?.score ?? 0) > 0);
  const promedio =
    withScore.length > 0
      ? (
          withScore.reduce((sum, s) => sum + (s.userSubject?.score ?? 0), 0) /
          withScore.length
        ).toFixed(1)
      : null;

  const approvedCount = enrolled.filter(
    (s) => s.userSubject?.status === "approved" || (s.userSubject?.score ?? 0) >= 4
  ).length;

  const inProgressCount = enrolled.filter(
    (s) => s.userSubject?.status === "in_progress" && (s.userSubject?.score ?? 0) < 4
  ).length;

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
              const catSubjects = cat.subject.filter((s) => s.userSubject !== null);
              if (catSubjects.length === 0) return null;
              return (
                <Card key={cat.id}>
                  <CardHeader>
                    <CardTitle className="text-base">{cat.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    {catSubjects.map((s) => {
                      const us = s.userSubject!;
                      const isApproved = us.status === "approved" || us.score >= 4;
                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-4"
                        >
                          <span className="text-sm text-neutral-800 flex-1">
                            {s.name}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <ScoreEditor
                              userSubjectId={us.id}
                              initialScore={us.score}
                              onSaved={(newScore) =>
                                handleScoreSaved(cat.id, s.id, newScore)
                              }
                            />
                            <Badge
                              variant={isApproved ? "default" : "secondary"}
                              className={
                                isApproved
                                  ? "bg-green-100 text-green-800 border-green-200"
                                  : "bg-orange-100 text-orange-800 border-orange-200"
                              }
                            >
                              {isApproved ? "Aprobada" : "Cursando"}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {enrolled.length === 0 && !loading && (
            <p className="text-center text-sm text-muted-foreground">
              Aún no tenés materias registradas. Descargá Muy App para agregar tus materias.
            </p>
          )}
        </>
      )}
    </div>
  );
}
