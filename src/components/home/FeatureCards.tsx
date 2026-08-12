import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openRegisterModal } from '@/stores/modalStore';

const cardClass =
  'group flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-6 transition hover:border-[#EB5E29]/50 hover:shadow-md text-left w-full';

function OpinionIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  );
}

function PlanIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function NotesIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  );
}

function IconWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#EB5E29]">
      {children}
    </div>
  );
}

function CardBody({ title, description, panelChip }: { title: string; description: string; panelChip?: boolean }) {
  return (
    <div>
      {panelChip && (
        <span className="mb-2 inline-block rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-semibold text-orange-700">
          En tu panel
        </span>
      )}
      <h3 className="font-semibold text-neutral-900 group-hover:text-[#EB5E29] leading-snug">{title}</h3>
      <p className="mt-1 text-sm text-neutral-500 leading-snug">{description}</p>
    </div>
  );
}

export default function FeatureCards() {
  const [mounted, setMounted] = useState(false);
  const $auth = useStore(isAuthenticated);
  useEffect(() => { setMounted(true); }, []);

  // Before mount: render private cards as links (matches SSR, avoids #418).
  // After mount: switch to button if not authenticated.
  const isAuth = mounted && $auth;
  const showAuthLinks = !mounted || isAuth;

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

      {/* Public: Opiniones */}
      <a href="/mis-opiniones" className={cardClass}>
        <IconWrapper><OpinionIcon /></IconWrapper>
        <CardBody
          title="Opiniones de cátedras"
          description="Leé lo que dicen los que ya cursaron antes de elegir."
        />
      </a>

      {/* Public: Planificador */}
      <a href="/planificador" className={cardClass}>
        <IconWrapper><PlanIcon /></IconWrapper>
        <CardBody
          title="Planificá tu carrera"
          description="Armá un plan año a año según tus correlativas."
        />
      </a>

      {/* Auth-gated: Notas */}
      {showAuthLinks ? (
        <a href="/panel/materias" className={cardClass}>
          <IconWrapper><NotesIcon /></IconWrapper>
          <CardBody
            title="Llevá tus notas y tu promedio"
            description="Registrá aprobadas, notas y seguí tu avance en tiempo real."
            panelChip
          />
        </a>
      ) : (
        <button className={cardClass} onClick={() => openRegisterModal()}>
          <IconWrapper><NotesIcon /></IconWrapper>
          <CardBody
            title="Llevá tus notas y tu promedio"
            description="Registrá aprobadas, notas y seguí tu avance en tiempo real."
            panelChip
          />
        </button>
      )}

      {/* Auth-gated: Chat */}
      {showAuthLinks ? (
        <a href="/panel/grupos" className={cardClass}>
          <IconWrapper><ChatIcon /></IconWrapper>
          <CardBody
            title="Chat con los que cursan lo mismo"
            description="Grupos automáticos por materia para coordinarte con compañeros."
            panelChip
          />
        </a>
      ) : (
        <button className={cardClass} onClick={() => openRegisterModal()}>
          <IconWrapper><ChatIcon /></IconWrapper>
          <CardBody
            title="Chat con los que cursan lo mismo"
            description="Grupos automáticos por materia para coordinarte con compañeros."
            panelChip
          />
        </button>
      )}

    </div>
  );
}
