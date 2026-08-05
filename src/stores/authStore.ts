import { atom } from 'nanostores';
import { jwtDecode } from "jwt-decode";
import type { User } from '@/interfaces/User';

// Función para obtener el token inicial del localStorage
const getInitialToken = () => {
  if (typeof window !== 'undefined') {
    try {
      return localStorage.getItem('authToken');
    } catch {
      return null;
    }
  }
  return null;
};

export const authToken = atom<string | null>(getInitialToken());
export const isAuthenticated = atom<boolean>(!!getInitialToken());
export const currentUser = atom<User | null>(null);
export const isInOnboarding = atom<boolean>(false);

export function login(token: string) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('authToken', token);
    } catch {}
  }
  authToken.set(token);
  isAuthenticated.set(true);
  // Decodificar el token y establecer los datos del usuario
  try {
    const data: { userData: User } = jwtDecode(token);
    currentUser.set(data.userData);
    setTimeout(() => {
      isInOnboarding.set(data.userData.career_id === null);
    }, 2000);
  } catch (error) {
    console.error('Error al decodificar el token:', error);
    // Token corrupto o de formato inválido — limpiar sesión
    if (typeof window !== 'undefined') {
      try { localStorage.removeItem('authToken'); } catch {}
    }
    authToken.set(null);
    isAuthenticated.set(false);
    currentUser.set(null);
  }
}

export function logout() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('authToken');
    } catch {}
    window.location.href = '/';
  }
  authToken.set(null);
  isAuthenticated.set(false);
  currentUser.set(null);
}

// Función para obtener los datos del usuario actual
export function getCurrentUser(): User | null {
  const user = currentUser.get();
  if (user) {
    return user;
  }
  const token = authToken.get();
  if (token) {
    try {
      const data: { userData: User } = jwtDecode(token);
      currentUser.set(data.userData);
      return data.userData;
    } catch (error) {
      console.error('Error al decodificar el token:', error);
      currentUser.set(null);
    }
  }
  return null;
}