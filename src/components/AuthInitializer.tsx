import { useEffect } from 'react';
import { login } from '@/stores/authStore';

export function AuthInitializer() {
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) login(token);
  }, []);

  return null;
}
