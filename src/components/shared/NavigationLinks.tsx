import React from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import ClientOnly from './ClientOnly';

const linkClass =
  'text-sm font-medium text-neutral-700 hover:text-[#EB5E29] transition-colors';

const NavigationLinks: React.FC = () => {
  const $isAuthenticated = useStore(isAuthenticated);
  return (
    <nav className="flex items-center space-x-6">
      <a href="/#facultades" className={linkClass}>Facultades</a>
      <a href="/mis-opiniones" className={linkClass}>Opiniones</a>
      <a href="/ofertas" className={linkClass}>Ofertas</a>
      <a href="/blog" className={linkClass}>Blog</a>
      {$isAuthenticated && (
        <a href="/mis-opiniones" className={linkClass}>Mis Opiniones</a>
      )}
      {$isAuthenticated && (
        <a href="/mis-materias" className={linkClass}>Mis Materias</a>
      )}
    </nav>
  );
};

const NavigationLinksClientOnly: React.FC = (props) => (
  <ClientOnly>
    <NavigationLinks {...props} />
  </ClientOnly>
);

export default NavigationLinksClientOnly;