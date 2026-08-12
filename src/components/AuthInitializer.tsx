import { useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { login, currentUser } from '@/stores/authStore';
import { initAmplitude, identifyUser } from '@/lib/amplitude';

export function AuthInitializer({ amplitudeKey = '' }: { amplitudeKey?: string }) {
  const $user = useStore(currentUser);

  useEffect(() => {
    initAmplitude(amplitudeKey);
    const token = localStorage.getItem('authToken');
    if (token) login(token);
  }, []);

  useEffect(() => {
    if ($user?.id) identifyUser($user.id);
  }, [$user?.id]);

  return null;
}
