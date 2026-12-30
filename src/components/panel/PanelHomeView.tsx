import React, { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Loader2,
  MessageSquare,
} from "lucide-react";
import { currentUser } from "@/stores/authStore";
import {
  getUserSubjectCategories,
  type SubjectWithUserData,
} from "@/services/subject.service";
import Api from "@/services";
import PanelAsistente from "@/components/panel/PanelAsistente";

// ── Types ────────────────────────────────────────────────────────────────────

type GroupRow = {
  group_id: number;
  subject_id: number;
  subject_name: string;
  member_count: number;
  last_message_at: string | null;
};

type UserEvent = {
  id: number;
  type: string;
  event_date: string;
  subject_id?: number | null;
};

type AcademicEvent = {
  id: number;
  title: string;
  start_date: string;
};

type ProfileStats = {
  approved_count: number;
  resources_count: number;
  opinions_count: number;
};

type AssistantMsg = {
  text: string;
  icon: "calendar" | "chat";
  href: string | null;
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysUntil(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.round(
    (new Date(y, m - 1, d).getTime() - today.getTime()) / 86400000,
  );
}

function isToday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return new Date(dateStr).toDateString() === new Date().toDateString();
}

const USER_EVENT_LABELS: Record<string, string> = {
  parcial: "parcial",
  tp: "TP",
  final: "final",
  estudio: "sesión de estudio",
  cursada: "cursada",
  otro: "evento",
};

// ── Skeleton ─────────────────────────────────────────────────────────────────

function Skel({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded bg-neutral-200 ${className ?? ""}`} />
  );
}

// ── AssistantCard ─────────────────────────────────────────────────────────────

function AssistantCard({
  msg,
  loading,
}: {
  msg: AssistantMsg | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="rounded-xl bg-[#2A2320] p-4 flex gap-3">
        <Skel className="w-10 h-10 rounded-xl shrink-0 bg-neutral-700" />
        <div className="flex-1 space-y-2 py-1">
          <Skel className="h-3 w-24 bg-neutral-700" />
          <Skel className="h-4 w-full bg-neutral-700" />
          <Skel className="h-4 w-3/4 bg-neutral-700" />
        </div>
      </div>
    );
  }

  if (!msg) return null;

  const Icon = msg.icon === "chat" ? MessageSquare : CalendarDays;

  const inner = (
    <div className="rounded-xl bg-[#2A2320] p-4 flex gap-3">
      <div className="w-10 h-10 rounded-xl bg-[#EB5E29] flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-bold text-[#EB5E29] tracking-wide mb-1">
          MUY · TU ASISTENTE
        </p>
        <p className="text-sm text-white leading-snug">{msg.text}</p>
      </div>
    </div>
  );

  return msg.href ? (
    <a href={msg.href} className="block hover:opacity-90 transition-opacity">
      {inner}
    </a>
  ) : (
    inner
  );
}

// ── SubjectCursandoCard ───────────────────────────────────────────────────────

function SubjectCursandoCard({
  subject,
  group,
  cursandoCount,
  opinionCount,
}: {
  subject: SubjectWithUserData;
  group: GroupRow | undefined;
  cursandoCount: number;
  opinionCount: number;
}) {
  const recentActivity = group?.last_message_at
    ? Date.now() - new Date(group.last_message_at).getTime() < 86400000
    : false;

  return (
    <div
      className="rounded-xl border border-neutral-200 bg-white px-4 py-4 cursor-pointer hover:border-neutral-300 transition-colors"
      onClick={() => { window.location.href = "/panel/materias"; }}
    >
      <p className="text-base font-bold text-[#2A2320] leading-snug mb-3">
        {subject.name}
      </p>

      <div className="flex items-center gap-4 text-sm">
        <span>
          <span className="font-bold text-[#EB5E29]">{cursandoCount}</span>{" "}
          <span className="text-neutral-500">cursando</span>
        </span>
        {opinionCount > 0 && (
          <>
            <span className="text-neutral-300">|</span>
            <span>
              <span className="font-bold text-[#EB5E29]">{opinionCount}</span>{" "}
              <span className="text-neutral-500">opiniones</span>
            </span>
          </>
        )}
      </div>

      {group && (
        <a
          href={`/panel/grupos?subject=${group.subject_id}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-[#EB5E29] hover:underline"
        >
          {recentActivity && (
            <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
          )}
          Entrar al chat
          <ChevronRight className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

// ── PanelProgressCard ─────────────────────────────────────────────────────────

function PanelProgressCard({
  inProgressCount,
  stats,
  loading,
}: {
  inProgressCount: number;
  stats: ProfileStats;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-orange-200 bg-gradient-to-br from-orange-50 to-orange-100 p-4 space-y-3">
        <Skel className="h-3 w-20 bg-orange-200" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <Skel className="w-5 h-5 rounded-full bg-orange-200 shrink-0" />
            <Skel className="h-3 flex-1 bg-orange-200" />
          </div>
        ))}
      </div>
    );
  }

  const steps = [
    {
      key: "cursando",
      label: "Marcá qué cursás",
      sublabel: "Materias y grupos de estudio",
      done: inProgressCount > 0,
      href: "/panel/materias",
    },
    {
      key: "notas",
      label: "Mis notas",
      sublabel: "Tu promedio y tu avance",
      done: stats.approved_count > 0,
      href: "/panel/materias",
    },
    {
      key: "apunte",
      label: "Subí un apunte",
      sublabel: "Disponible en la app",
      done: stats.resources_count > 0,
      href: null,
    },
    {
      key: "opinion",
      label: "Dejá una opinión",
      sublabel: "Ayudá a elegir cátedra",
      done: stats.opinions_count > 0,
      href: "/panel/opiniones",
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const pct = Math.round((doneCount / 4) * 100);

  return (
    <div className="rounded-xl border border-orange-200 bg-gradient-to-br from-[#FFF3EC] to-[#FDE7DA] px-4 pt-4 pb-2">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-[#DA673A] tracking-wide">
          TU CUENTA
        </p>
        <p className="text-[11px] text-[#B84A22]">
          {doneCount} de 4{" "}
          <span className="text-neutral-500">· {pct}%</span>
        </p>
      </div>

      {steps.map((step, i) => {
        const isLast = i === steps.length - 1;
        const row = (
          <div
            className={`flex items-start gap-2.5 py-2.5 ${!isLast ? "border-b border-orange-200" : ""}`}
          >
            {step.done ? (
              <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
            ) : (
              <ChevronRight className="w-5 h-5 text-[#DA673A] shrink-0 mt-0.5" />
            )}
            <div>
              <p
                className={`text-sm font-semibold leading-tight ${
                  step.done ? "text-neutral-400" : "text-neutral-800"
                }`}
              >
                {step.label}
              </p>
              <p
                className={`text-xs mt-0.5 ${
                  step.done ? "text-neutral-300" : "text-neutral-500"
                }`}
              >
                {step.sublabel}
              </p>
            </div>
          </div>
        );

        if (step.done || !step.href) return <div key={step.key}>{row}</div>;
        return (
          <a key={step.key} href={step.href} className="block hover:bg-orange-100/50 rounded -mx-1 px-1">
            {row}
          </a>
        );
      })}
    </div>
  );
}

// ── PanelHomeView (main) ──────────────────────────────────────────────────────

export default function PanelHomeView() {
  const $user = useStore(currentUser);

  const [inProgressSubjects, setInProgressSubjects] = useState<SubjectWithUserData[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);

  const [stats, setStats] = useState<ProfileStats>({
    approved_count: 0,
    resources_count: 0,
    opinions_count: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  const [userEvents, setUserEvents] = useState<UserEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);

  const [academicEvents, setAcademicEvents] = useState<AcademicEvent[]>([]);
  const [academicLoading, setAcademicLoading] = useState(true);

  const [offers, setOffers] = useState<any[]>([]);
  const [offersLoading, setOffersLoading] = useState(true);

  const [cursandoCounts, setCursandoCounts] = useState<Record<number, number>>({});
  const [opinionCounts, setOpinionCounts] = useState<Record<number, number>>({});

  // ── Fetches (all parallel) ─────────────────────────────────────────────────

  useEffect(() => {
    // Still waiting for AuthInitializer to decode the token — do nothing
    if (!$user?.id) return;

    // No career_id: PanelNav will redirect to /onboarding. Resolve loading
    // states so the page doesn't hang on skeletons in the interim flash.
    if (!$user.career_id) {
      setSubjectsLoading(false);
      setStatsLoading(false);
      setEventsLoading(false);
      setGroupsLoading(false);
      setAcademicLoading(false);
      setOffersLoading(false);
      return;
    }

    getUserSubjectCategories($user.career_id)
      .then((data) => {
        setInProgressSubjects(
          data.flatMap((cat) =>
            cat.subject.filter((s) => s.userSubject?.status === "in_progress"),
          ),
        );
      })
      .catch(() => {})
      .finally(() => setSubjectsLoading(false));

    Api.get<any>(`user/${$user.id}/profile-stats`)
      .then((data: any) => {
        if (data && typeof data === "object") setStats((p) => ({ ...p, ...data }));
      })
      .catch(() => {})
      .finally(() => setStatsLoading(false));

    Api.get<any>("user-events")
      .then((data: any) => {
        setUserEvents(Array.isArray(data) ? data : data?.data ?? []);
      })
      .catch(() => {})
      .finally(() => setEventsLoading(false));

    Api.get<any>("study-groups/my-groups")
      .then((data: any) => {
        setGroups(Array.isArray(data) ? data : []);
      })
      .catch(() => {})
      .finally(() => setGroupsLoading(false));

    const facultyId = $user.faculty_id ?? ($user as any).career?.faculty?.id;
    if (facultyId) {
      Api.get<any>(`academic-events/${facultyId}?from=${todayISO()}`)
        .then((data: any) => {
          setAcademicEvents(Array.isArray(data) ? data : data?.data ?? []);
        })
        .catch(() => {})
        .finally(() => setAcademicLoading(false));
    } else {
      setAcademicLoading(false);
    }

    Api.get<any>("offer/all/work?onlyAvailable=true")
      .then((data: any) => {
        setOffers(Array.isArray(data) ? data : []);
      })
      .catch(() => {})
      .finally(() => setOffersLoading(false));
  }, [$user?.id, $user?.career_id]);

  // ── Bulk counts (dependent on inProgressSubjects) ──────────────────────────

  const prevIdsRef = useRef("");
  useEffect(() => {
    if (inProgressSubjects.length === 0) return;
    const ids = inProgressSubjects.map((s) => s.id).join(",");
    if (ids === prevIdsRef.current) return;
    prevIdsRef.current = ids;

    Api.get<any>(`subject/cursando-count?ids=${ids}`)
      .then((data: any) => {
        if (data && typeof data === "object" && !Array.isArray(data)) {
          const map: Record<number, number> = {};
          Object.entries(data).forEach(([k, v]) => { map[Number(k)] = Number(v); });
          setCursandoCounts(map);
        }
      })
      .catch(() => {});

    Api.get<any>(`subject/opinion-count?ids=${ids}`)
      .then((data: any) => {
        if (data && typeof data === "object" && !Array.isArray(data)) {
          const map: Record<number, number> = {};
          Object.entries(data).forEach(([k, v]) => { map[Number(k)] = Number(v); });
          setOpinionCounts(map);
        }
      })
      .catch(() => {});
  }, [inProgressSubjects]);

  // ── Assistant message ──────────────────────────────────────────────────────

  const assistantMsg = useMemo<AssistantMsg | null>(() => {
    if (subjectsLoading || eventsLoading || groupsLoading || academicLoading) return null;

    const today = todayISO();

    // Priority 1: user event within 7 days
    const upcoming = userEvents
      .filter((e) => e.event_date >= today)
      .sort((a, b) => a.event_date.localeCompare(b.event_date));
    for (const ev of upcoming) {
      const days = daysUntil(ev.event_date);
      if (days <= 7) {
        const subject = inProgressSubjects.find((s) => s.id === ev.subject_id);
        const typeLabel = USER_EVENT_LABELS[ev.type] ?? ev.type;
        const inLabel =
          days === 0 ? "hoy" : days === 1 ? "mañana" : `en ${days} días`;
        const text = subject
          ? `Tenés ${typeLabel} de ${subject.name} ${inLabel}.`
          : `Tenés ${typeLabel} ${inLabel}.`;
        return { text, icon: "calendar", href: "/panel/materias" };
      }
    }

    // Priority 2: group with activity today
    for (const g of groups) {
      if (isToday(g.last_message_at)) {
        const subject = inProgressSubjects.find((s) => s.id === g.subject_id);
        if (subject) {
          return {
            text: `Hay actividad en el grupo de ${subject.name}.`,
            icon: "chat",
            href: `/panel/grupos?subject=${g.subject_id}`,
          };
        }
      }
    }

    // Priority 3: academic event within 30 days
    for (const ev of academicEvents) {
      const days = daysUntil(ev.start_date);
      if (days >= 0 && days <= 30) {
        const inLabel =
          days === 0 ? "es hoy" : days === 1 ? "es mañana" : `en ${days} días`;
        return {
          text: `${ev.title} ${inLabel}.`,
          icon: "calendar",
          href: null,
        };
      }
    }

    // Priority 4: default
    const first = inProgressSubjects[0];
    if (first) {
      return {
        text: `No sabemos cuándo es el parcial de ${first.name}. Podés cargarlo en la app.`,
        icon: "calendar",
        href: null,
      };
    }

    return null;
  }, [
    subjectsLoading, eventsLoading, groupsLoading, academicLoading,
    userEvents, groups, academicEvents, inProgressSubjects,
  ]);

  const assistantLoading = subjectsLoading || eventsLoading || groupsLoading || academicLoading;
  const progressLoading = subjectsLoading || statsLoading;

  // ── Auth loading state ─────────────────────────────────────────────────────

  if (!$user) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const firstName = $user.name?.trim().split(/\s+/)[0] ?? "";
  const careerName = ($user as any).career?.name ?? "";

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">

      {/* ── Main column ── */}
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Hola, {firstName}
          </h1>
          {careerName && (
            <p className="text-sm text-neutral-500 mt-0.5">{careerName}</p>
          )}
        </div>

        <AssistantCard msg={assistantMsg} loading={assistantLoading} />

        <PanelAsistente />

        <div>
          <p className="text-[11px] font-bold text-[#DA673A] tracking-wide mb-3">
            CURSANDO ESTE CUATRIMESTRE
          </p>

          {subjectsLoading ? (
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3"
                >
                  <Skel className="h-5 w-3/4" />
                  <Skel className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : inProgressSubjects.length === 0 ? (
            <a
              href="/panel/materias"
              className="block rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-400 hover:border-neutral-400 transition-colors"
            >
              No tenés materias marcadas como cursando.
              <br />
              <span className="text-[#EB5E29] font-medium">Ir a Materias</span>
            </a>
          ) : (
            <div className="flex flex-col gap-3">
              {inProgressSubjects.map((s) => (
                <SubjectCursandoCard
                  key={s.id}
                  subject={s}
                  group={groups.find((g) => g.subject_id === s.id)}
                  cursandoCount={cursandoCounts[s.id] ?? 0}
                  opinionCount={opinionCounts[s.id] ?? 0}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Sidebar ── */}
      <div className="flex flex-col gap-4">
        <PanelProgressCard
          inProgressCount={inProgressSubjects.length}
          stats={stats}
          loading={progressLoading}
        />

        {offersLoading ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3">
            <Skel className="h-3 w-28" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-1.5 py-1">
                <Skel className="h-4 w-full" />
                <Skel className="h-3 w-2/3" />
              </div>
            ))}
          </div>
        ) : offers.length > 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white px-4 pt-4 pb-2">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] font-bold text-[#DA673A] tracking-wide">
                OFERTAS LABORALES
              </p>
              <a href="/ofertas" className="text-xs text-[#EB5E29] hover:underline">
                ver todas
              </a>
            </div>
            {offers.slice(0, 5).map((offer: any) => (
              <a
                key={offer.id}
                href="/ofertas"
                className="flex items-start gap-2 py-2.5 border-b border-neutral-100 last:border-0 hover:opacity-75 transition-opacity"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-800 line-clamp-2">
                    {offer.title ?? offer.name}
                  </p>
                  {(offer.company ?? offer.company_name) && (
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {offer.company ?? offer.company_name}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
