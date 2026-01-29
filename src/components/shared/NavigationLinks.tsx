import React from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import ClientOnly from './ClientOnly';

const NavigationLinks: React.FC = () => {
  const $isAuthenticated = useStore(isAuthenticated);
  return (
    <nav className="flex items-center space-x-4">
      <a href="/" className="text-foreground hover:text-primary transition-colors">Opiniones</a>
      <a href="/blog" className="text-foreground hover:text-primary transition-colors">Blog</a>
      {$isAuthenticated && (
        <a href="/mis-opiniones" className="text-foreground hover:text-primary transition-colors">Mis Opiniones</a>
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