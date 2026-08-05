import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { Loader2 } from "lucide-react";
import { currentUser } from "@/stores/authStore";
import { openLoginModal } from "@/stores/modalStore";
import { getUserSubjectCategories, type UserSubjectCategory } from "@/services/subject.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
                            {us.score > 0 && (
                              <span className="text-sm font-semibold text-neutral-700 w-4 text-right">
                                {us.score}
                              </span>
                            )}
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
