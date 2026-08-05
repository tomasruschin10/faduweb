import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { BookOpen, Home, User, Users } from "lucide-react";
import { authToken, currentUser } from "@/stores/authStore";

const NAV_LINKS = [
  { href: "/panel", label: "Inicio", Icon: Home },
  { href: "/panel/materias", label: "Materias", Icon: BookOpen },
  { href: "/panel/grupos", label: "Grupos", Icon: Users },
  { href: "/panel/perfil", label: "Perfil", Icon: User },
];

export default function PanelNav() {
  const $token = useStore(authToken);
  const $user = useStore(currentUser);
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    setPathname(window.location.pathname);
  }, []);

  useEffect(() => {
    if ($token === null && $user === null) {
      window.location.href = "/";
    }
  }, [$token, $user]);

  const isLoading = $token !== null && $user === null;

  const firstName = $user?.name?.trim().split(/\s+/)[0] ?? "";
  const career = $user?.career as any;
  const careerLabel =
    [career?.name, career?.faculty?.title ?? career?.faculty?.name]
      .filter(Boolean)
      .join(" · ") || "";

  const isActive = (href: string) =>
    href === "/panel"
      ? pathname === "/panel" || pathname === "/panel/"
      : pathname.startsWith(href);

  return (
    <>
      {/* ── Desktop: sidebar vertical fijo ── */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-[220px] bg-white border-r border-neutral-200 flex-col z-40">
        {/* Brand + user info */}
        <div className="px-5 pt-6 pb-5 border-b border-neutral-100">
          <a
            href="/panel"
            className="text-[#EB5E29] font-bold text-xl tracking-tight"
          >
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
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          {NAV_LINKS.map(({ href, label, Icon }) => (
            <a
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive(href)
                  ? "bg-orange-50 text-[#EB5E29]"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </a>
          ))}
        </nav>
      </aside>

      {/* ── Mobile: bottom bar ── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200 z-40 flex">
        {NAV_LINKS.map(({ href, label, Icon }) => (
          <a
            key={href}
            href={href}
            className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
              isActive(href) ? "text-[#EB5E29]" : "text-neutral-500"
            }`}
          >
            <Icon className="w-5 h-5" />
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}
