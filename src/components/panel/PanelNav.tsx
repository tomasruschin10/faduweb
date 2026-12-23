import React, { useEffect, useRef, useState } from "react";
import { useStore } from "@nanostores/react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Heart,
  Home,
  Map,
  MessageSquare,
  MoreHorizontal,
  Tag,
  User,
  Users,
  X,
} from "lucide-react";
import { authToken, currentUser } from "@/stores/authStore";
import { unreadNotifCount } from "@/stores/notifStore";
import Api from "@/services";

// ── Nav links ─────────────────────────────────────────────────────────────────
// desktopOnly: true  → shown only in sidebar, not in mobile bottom bar.
//              false → shown in both.

const NAV_LINKS = [
  { href: "/panel",                label: "Inicio",          Icon: Home,          desktopOnly: false },
  { href: "/panel/materias",       label: "Materias",        Icon: BookOpen,      desktopOnly: false },
  { href: "/panel/grupos",         label: "Grupos",          Icon: Users,         desktopOnly: false },
  { href: "/panel/planes",         label: "Planes",          Icon: ClipboardList, desktopOnly: true  },
  { href: "/planificador",         label: "Planificador",    Icon: Map,           desktopOnly: true  },
  { href: "/panel/opiniones",      label: "Opiniones",       Icon: MessageSquare, desktopOnly: true  },
  { href: "/panel/historias",      label: "Historias",       Icon: Heart,         desktopOnly: true  },
  { href: "/panel/descuentos",     label: "Descuentos",      Icon: Tag,           desktopOnly: true  },
  { href: "/panel/calendario",     label: "Calendario",      Icon: CalendarDays,  desktopOnly: true  },
  { href: "/panel/notificaciones", label: "Notificaciones",  Icon: Bell,          desktopOnly: false },
  { href: "/panel/perfil",         label: "Perfil",          Icon: User,          desktopOnly: false },
];

const MOBILE_LINKS = NAV_LINKS.filter((l) => !l.desktopOnly);

// ── Component ─────────────────────────────────────────────────────────────────

export default function PanelNav() {
  const $token    = useStore(authToken);
  const $user     = useStore(currentUser);
  const $unread   = useStore(unreadNotifCount);
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    setPathname(window.location.pathname);
  }, []);

  // Auth guard: no token → home; token loaded but no career_id → onboarding
  useEffect(() => {
    if ($token === null && $user === null) {
      window.location.href = "/";
      return;
    }
    // $user is null while AuthInitializer is decoding the token — wait for it
    if ($token !== null && $user === null) return;
    if ($user && !$user.career_id) {
      window.location.href = "/onboarding";
    }
  }, [$token, $user]);

  // Fetch unread count once auth is available
  useEffect(() => {
    if (!$token) return;
    Api.get<{ count: number }>("/in-app-notifications/unread-count")
      .then((res) => unreadNotifCount.set(res.count ?? 0))
      .catch(() => {});
  }, [$token]);

  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // Close "Más" menu when clicking outside
  useEffect(() => {
    if (!moreOpen) return;
    function onClickOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [moreOpen]);

  const isLoading  = $token !== null && $user === null;
  const firstName  = $user?.name?.trim().split(/\s+/)[0] ?? "";
  const career     = $user?.career as any;
  const careerLabel =
    [career?.name, career?.faculty?.title ?? career?.faculty?.name]
      .filter(Boolean)
      .join(" · ") || "";

  const isActive = (href: string) =>
    href === "/panel"
      ? pathname === "/panel" || pathname === "/panel/"
      : pathname.startsWith(href);

  // ── Link renderer helpers ─────────────────────────────────────────────────

  function SidebarLink({ href, label, Icon }: { href: string; label: string; Icon: React.ElementType }) {
    const active = isActive(href);
    const isNotif = href === "/panel/notificaciones";
    return (
      <a
        href={href}
        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          active
            ? "bg-orange-50 text-[#EB5E29]"
            : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
        }`}
      >
        <div className="relative shrink-0">
          <Icon className="w-4 h-4" />
          {isNotif && $unread > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
              {$unread > 9 ? "9+" : $unread}
            </span>
          )}
        </div>
        {label}
      </a>
    );
  }

  function MobileLink({ href, label, Icon }: { href: string; label: string; Icon: React.ElementType }) {
    const active = isActive(href);
    const isNotif = href === "/panel/notificaciones";
    return (
      <a
        href={href}
        className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
          active ? "text-[#EB5E29]" : "text-neutral-500"
        }`}
      >
        <div className="relative">
          <Icon className="w-5 h-5" />
          {isNotif && $unread > 0 && (
            <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
              {$unread > 9 ? "9+" : $unread}
            </span>
          )}
        </div>
        {label}
      </a>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Desktop: vertical sidebar ── */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-[220px] bg-white border-r border-neutral-200 flex-col z-40">
        {/* Brand + user info */}
        <div className="px-5 pt-6 pb-5 border-b border-neutral-100">
          <a href="/panel" className="text-[#EB5E29] font-bold text-xl tracking-tight">
            muy
          </a>

          {isLoading ? (
            <div className="mt-3 space-y-2">
              <div className="h-3 w-24 rounded animate-pulse bg-neutral-200" />
              <div className="h-3 w-32 rounded animate-pulse bg-neutral-200" />
            </div>
          ) : $user ? (
            <div className="mt-3">
              <p className="text-sm font-semibold text-neutral-800 truncate">
                {firstName}
              </p>
              {careerLabel && (
                <p className="text-xs text-[#EB5E29] truncate mt-0.5 leading-snug">
                  {careerLabel}
                </p>
              )}
            </div>
          ) : null}
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
          {NAV_LINKS.map(({ href, label, Icon }) => (
            <SidebarLink key={href} href={href} label={label} Icon={Icon} />
          ))}
        </nav>
      </aside>

      {/* ── Mobile: bottom bar ── */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40" ref={moreRef}>
        {/* "Más" popup menu — appears above the bar */}
        {moreOpen && (
          <div className="absolute bottom-full right-0 mb-1 mr-1 w-48 bg-white rounded-2xl border border-neutral-200 shadow-xl overflow-hidden">
            {NAV_LINKS.filter((l) => l.desktopOnly).map(({ href, label, Icon }) => (
              <a
                key={href}
                href={href}
                onClick={() => setMoreOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-b border-neutral-100 last:border-0 ${
                  isActive(href)
                    ? "text-[#EB5E29] bg-orange-50"
                    : "text-neutral-700 hover:bg-neutral-50"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </a>
            ))}
          </div>
        )}

        <nav className="bg-white border-t border-neutral-200 flex">
          {MOBILE_LINKS.map(({ href, label, Icon }) => (
            <MobileLink key={href} href={href} label={label} Icon={Icon} />
          ))}

          {/* "Más" toggle button */}
          <button
            onClick={() => setMoreOpen((o) => !o)}
            className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
              moreOpen ? "text-[#EB5E29]" : "text-neutral-500"
            }`}
          >
            {moreOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <MoreHorizontal className="w-5 h-5" />
            )}
            Más
          </button>
        </nav>
      </div>
    </>
  );
}
