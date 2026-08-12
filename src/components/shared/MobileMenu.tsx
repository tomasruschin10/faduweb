import React, { useState, useEffect } from "react";
import { useStore } from "@nanostores/react";
import { Button } from "@/components/ui/button";
import { isAuthenticated } from "@/stores/authStore";
import CreateOpinionButton from "../shared/CreateOpinionButton";
import AuthButton from "../shared/AuthButton";

const PUBLIC_LINKS = [
  { label: "Facultades", href: "/#facultades" },
  { label: "Opiniones", href: "/mis-opiniones" },
  { label: "Ofertas", href: "/ofertas" },
  { label: "Blog", href: "/blog" },
  { label: "Planificador", href: "/planificador" },
];

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  // Start as false to match SSR output; update after mount to avoid #418
  const [mounted, setMounted] = useState(false);
  const $auth = useStore(isAuthenticated);
  useEffect(() => { setMounted(true); }, []);
  const showAuth = mounted && $auth;

  return (
    <div className="relative">
      <Button
        className="size-9 flex items-center justify-center"
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir menú móvil"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-menu !h-8 !w-8" aria-hidden="true"><path d="M4 12h16"></path><path d="M4 18h16"></path><path d="M4 6h16"></path></svg>
      </Button>

      {open && (
        <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setOpen(false)} />
      )}

      <div
        className={`absolute right-0 top-12 z-50 bg-white rounded-lg shadow-lg transition-all duration-300 ${open ? "scale-100 opacity-100" : "scale-95 opacity-0 pointer-events-none"}`}
        style={{ minWidth: 200 }}
      >
        <ul className="flex flex-col p-4 gap-2">
          {/* Public nav links */}
          {PUBLIC_LINKS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="block px-3 py-2 rounded-md text-sm font-medium text-neutral-700 hover:bg-neutral-100 transition"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            </li>
          ))}

          <li className="border-t border-neutral-100 mt-1 pt-2">
            {showAuth ? (
              <a
                href="/panel"
                className="block px-3 py-2 rounded-md text-sm font-semibold text-white bg-[#EB5E29] hover:bg-[#D85A30] text-center transition"
                onClick={() => setOpen(false)}
              >
                Ir a mi panel
              </a>
            ) : (
              <a
                href="/download"
                className="block px-3 py-2 rounded-md text-sm font-semibold text-white bg-[#EB5E29] hover:bg-[#D85A30] text-center transition"
                onClick={() => setOpen(false)}
              >
                Descargar app
              </a>
            )}
          </li>

          <li>
            <CreateOpinionButton />
          </li>
          <li>
            <AuthButton />
          </li>
        </ul>
      </div>
    </div>
  );
}
