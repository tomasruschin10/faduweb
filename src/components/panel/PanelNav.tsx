import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { Loader2 } from "lucide-react";
import { authToken, currentUser, getCurrentUser } from "@/stores/authStore";

const NAV_LINKS = [
  { href: "/panel", label: "Inicio" },
  { href: "/panel/materias", label: "Materias" },
  { href: "/panel/grupos", label: "Grupos" },
  { href: "/panel/perfil", label: "Perfil" },
];

export default function PanelNav() {
  const $token = useStore(authToken);
  const $user = useStore(currentUser);
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    setPathname(window.location.pathname);
  }, []);

  // Si hay token pero currentUser está vacío (recarga de página),
  // decodificamos el JWT y seteamos currentUser.
  useEffect(() => {
    if ($token && !currentUser.get()) {
      getCurrentUser();
    }
  }, [$token]);

  // Guard: si no hay token ni usuario (y ya terminó de cargar), redirigir.
  useEffect(() => {
    if ($token === null && $user === null) {
      window.location.href = "/";
    }
  }, [$token, $user]);

  // "Cargando" = hay token pero user todavía no se decodificó.
  const isLoading = $token !== null && $user === null;

  const firstName = $user?.name?.trim().split(/\s+/)[0] ?? "";
  // Career puede traer `faculty` en el JWT aunque no esté tipado.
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
    <nav className="fixed top-0 left-0 right-0 z-50 h-14 bg-white border-b border-neutral-200 flex items-center gap-4 px-4 sm:px-6">
      {/* Brand */}
      <a
        href="/panel"
        className="text-[#EB5E29] font-bold text-lg tracking-tight shrink-0"
      >
        muy
      </a>

      {/* User info */}
      <div className="flex-1 min-w-0">
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-neutral-300" />
        ) : $user ? (
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-sm font-semibold text-neutral-800 shrink-0">
              {firstName}
            </span>
            {careerLabel && (
              <span className="text-xs text-[#EB5E29] truncate hidden sm:inline">
                {careerLabel}
              </span>
            )}
          </div>
        ) : null}
      </div>

      {/* Nav links */}
      <div className="flex items-center gap-0.5 shrink-0">
        {NAV_LINKS.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
              isActive(href)
                ? "bg-orange-50 text-[#EB5E29]"
                : "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100"
            }`}
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
