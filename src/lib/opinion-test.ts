import { trackEvent } from '@/lib/analytics';

/**
 * Test "das una, ves todas" en FADU. Mitad de los visitantes ve todo (a) y
 * mitad ve 2 opiniones y destapa el resto opinando o creando su cuenta (b).
 * El grupo va en el nombre del evento para leerlo directo en Google Analytics.
 */
const GROUP_KEY = 'muy_test_opiniones';
const UNLOCK_KEY = 'muy_opiniones_abiertas';

type Group = 'a' | 'b';

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

export function currentGroup(): Group | null {
  const g = read(GROUP_KEY);
  return g === 'a' || g === 'b' ? g : null;
}

/** Sin almacenamiento no podríamos recordar que ya opinó: esa persona ve todo. */
export function assignGroup(): Group {
  const forced = new URLSearchParams(window.location.search).get('ver_test');
  if (forced === 'a' || forced === 'b') return write(GROUP_KEY, forced) ? forced : 'a';
  const existing = currentGroup();
  if (existing) return existing;
  const group: Group = Math.random() < 0.5 ? 'a' : 'b';
  return write(GROUP_KEY, group) ? group : 'a';
}

export function isUnlocked(): boolean {
  return read(UNLOCK_KEY) === '1' || !!read('authToken');
}
export function unlockOpinions() {
  write(UNLOCK_KEY, '1');
}

export function trackTest(action: 'ver' | 'toca_opinar' | 'toca_cuenta' | 'opino' | 'creo_cuenta') {
  const g = currentGroup();
  if (g) trackEvent(`test_${action}_${g}`);
}
