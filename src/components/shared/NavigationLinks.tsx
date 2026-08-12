import React from 'react';
import ClientOnly from './ClientOnly';

const linkClass =
  'text-sm font-medium text-neutral-700 hover:text-[#EB5E29] transition-colors';

const NavigationLinks: React.FC = () => {
  return (
    <nav className="flex items-center space-x-6">
      <a href="/#facultades" className={linkClass}>Facultades</a>
      <a href="/mis-opiniones" className={linkClass}>Opiniones</a>
      <a href="/ofertas" className={linkClass}>Ofertas</a>
      <a href="/blog" className={linkClass}>Blog</a>
      <a href="/planificador" className={linkClass}>Planificador</a>
    </nav>
  );
};

const NavigationLinksClientOnly: React.FC = (props) => (
  <ClientOnly>
    <NavigationLinks {...props} />
  </ClientOnly>
);

export default NavigationLinksClientOnly;