import React, { useState } from 'react';
import { useStore } from '@nanostores/react';
import { Button } from "@/components/ui/button";
import { isAuthenticated, logout, getCurrentUser } from '@/stores/authStore';
import LoginModal from './LoginModal';
import RegisterModal from './RegisterModal';
import { LogOut } from 'lucide-react';
import { openLoginModal } from '@/stores/modalStore';
import ClientOnly from './ClientOnly';

const AuthButton: React.FC = () => {
  const $isAuthenticated = useStore(isAuthenticated);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  const $currentUser = getCurrentUser();
  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);
  const switchToLoginModal = () => {
    setIsRegisterModalOpen(false)
    setIsModalOpen(true);
  }

  if ($isAuthenticated && $currentUser) {
    return (
      <Button 
        variant="secondary" 
        onClick={logout} 
      >
        <span>{$currentUser.name}</span>
        <LogOut className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <Button variant="secondary" onClick={openLoginModal}>
      Iniciar sesión
    </Button>
  );
};

const AuthButtonClientOnly: React.FC = (props) => (
  <ClientOnly>
    <AuthButton {...props} />
  </ClientOnly>
);

export default AuthButtonClientOnly;