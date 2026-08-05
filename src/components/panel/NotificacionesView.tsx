import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import {
  Bell,
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  Megaphone,
  MessageSquare,
  User,
} from "lucide-react";
import { authToken } from "@/stores/authStore";
import { unreadNotifCount } from "@/stores/notifStore";
import Api from "@/services";

// ── Types ─────────────────────────────────────────────────────────────────────

type NotifType =
  | "academic"
  | "material"
  | "opinion"
  | "job"
  | "personal"
  | "manual";

type Notif = {
  id: number;
  title: string;
  body: string;
  type: NotifType;
  reference_id: number | null;
  read: 0 | 1;
  created_at: string;
};

type PageMeta = {
  total: number;
  page: number;
  per_page: number;
};

const PER_PAGE = 20;

// ── Type config ───────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<
  NotifType,
  { Icon: React.ElementType; bg: string; color: string; label: string; href: string | null }
> = {
  academic: {
    Icon: CalendarDays,
    bg: "#FCEBEB",
    color: "#A32D2D",
    label: "Académico",
    href: "/panel/calendario",
  },
  personal: {
    Icon: User,
    bg: "#E6F1FB",
    color: "#185FA5",
    label: "Personal",
    href: "/panel/calendario",
  },
  material: {
    Icon: FileText,
    bg: "#E1F5EE",
    color: "#0F6E56",
    label: "Material",
    href: "/panel", // /panel/materiales todavía no existe
  },
  opinion: {
    Icon: MessageSquare,
    bg: "#FCE7DC",
    color: "#EB5E29",
    label: "Opinión",
    href: "/panel/opiniones",
  },
  job: {
    Icon: Briefcase,
    bg: "#E6F1FB",
    color: "#185FA5",
    label: "Trabajo",
    href: null,
  },
  manual: {
    Icon: Megaphone,
    bg: "#FAEEDA",
    color: "#854F0B",
    label: "Aviso",
    href: null,
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
  });
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function NotificacionesView() {
  const $token = useStore(authToken);

  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [markingAll, setMarkingAll] = useState(false);

  // ── Fetch & refresh unread count ──────────────────────────────────────────

  async function fetchPage(p: number) {
    setLoading(true);
    try {
      const res = await Api.get<{ data: Notif[]; total: number; page: number; per_page: number }>(
        `/in-app-notifications?page=${p}&per_page=${PER_PAGE}`
      );
      setNotifs(res.data ?? []);
      setMeta({ total: res.total, page: res.page, per_page: res.per_page });
    } catch {}
    setLoading(false);
  }

  async function refreshUnreadCount() {
    try {
      const res = await Api.get<{ count: number }>("/in-app-notifications/unread-count");
      unreadNotifCount.set(res.count ?? 0);
    } catch {}
  }

  useEffect(() => {
    if (!$token) return;
    fetchPage(1);
    refreshUnreadCount();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [$token]);

  // ── Mark single as read ───────────────────────────────────────────────────

  async function markRead(notif: Notif) {
    // Optimistic update
    if (notif.read === 0) {
      setNotifs((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: 1 } : n))
      );
      unreadNotifCount.set(Math.max(0, unreadNotifCount.get() - 1));
    }

    try {
      await Api.put(`/in-app-notifications/${notif.id}/read`, {});
    } catch {}

    // Navigate if applicable
    const { href } = TYPE_CONFIG[notif.type] ?? {};
    if (href) {
      window.location.href = href;
    }
  }

  // ── Mark all as read ──────────────────────────────────────────────────────

  async function markAll() {
    setMarkingAll(true);
    try {
      await Api.put("/in-app-notifications/read-all", {});
      setNotifs((prev) => prev.map((n) => ({ ...n, read: 1 as const })));
      unreadNotifCount.set(0);
    } catch {}
    setMarkingAll(false);
  }

  // ── Pagination ────────────────────────────────────────────────────────────

  const totalPages = meta ? Math.ceil(meta.total / PER_PAGE) : 1;

  function goTo(p: number) {
    setPage(p);
    fetchPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const unread = notifs.filter((n) => n.read === 0).length;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-2xl mx-auto pb-10">
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        {unread > 0 && (
          <span className="text-xs text-neutral-500">
            {unread} sin leer
          </span>
        )}
        <button
          onClick={markAll}
          disabled={markingAll || unread === 0}
          className="ml-auto text-xs font-medium text-[#EB5E29] hover:underline disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {markingAll ? "Marcando…" : "Marcar todas como leídas"}
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
        </div>
      ) : notifs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center">
          <Bell className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-neutral-900">
            No tenés notificaciones.
          </p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white overflow-hidden">
          {notifs.map((n) => {
            const cfg = TYPE_CONFIG[n.type] ?? TYPE_CONFIG.manual;
            const { Icon } = cfg;
            const isUnread = n.read === 0;

            return (
              <button
                key={n.id}
                onClick={() => markRead(n)}
                className={`w-full text-left flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-neutral-50 ${
                  isUnread ? "bg-[#FCFAF7]" : "bg-white"
                }`}
              >
                {/* Icon */}
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: cfg.bg }}
                >
                  <Icon className="w-4 h-4" style={{ color: cfg.color }} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-[#185FA5] shrink-0" />
                    )}
                    <p className="text-sm font-semibold text-neutral-900 truncate">
                      {n.title}
                    </p>
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2 leading-relaxed">
                    {n.body}
                  </p>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {relativeTime(n.created_at)} · {cfg.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => goTo(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="flex items-center gap-1 px-4 py-2 rounded-xl border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>
          <span className="text-sm text-neutral-500">
            Página {page} de {totalPages}
          </span>
          <button
            onClick={() => goTo(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="flex items-center gap-1 px-4 py-2 rounded-xl border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Siguiente
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
