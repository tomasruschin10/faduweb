/**
 * Chequeo simple de que una opinión sea texto escrito de verdad y no teclas
 * al azar. No juzga si es buena ni mala: eso lo decide quien la revisa.
 * Probado con las 5.476 opiniones que había el 31/12/2026: aparte de las cortas, solo marca una ("Mmmmmm, no").
 * La mitad tenía 42 palabras o más; 8 de cada 10 llegaban a 20.
 */
export const MIN_WORDS = 20;

const COMMON = new Set(
  ('a al algo aprende aprendes asi aunque bien buena bueno cada catedra catedras clase clases como con cosas cuando curse cursada cursar da dan de del depende desde ' +
  'docente docentes dos el ella en entre era es esa ese eso esta estan este esto exigente fue gente hace hacen hasta hay ir la las le les lo los mas materia me mi mucha ' +
  'mucho muy nada ni no nos o para parciales pero poco por porque profe profes que recomiendo se ser si siempre sin sobre son su sus tambien te tenes ' +
  'tiene tienen todo todos tp tps trabajo tu tuve un una y ya').split(' '),
);
const KEYBOARD = /asdf|sdfg|dfgh|fghj|ghjk|hjkl|jklñ|qwer|wert|erty|uiop|zxcv|xcvb|cvbn|vbnm/;

function words(text: string): string[] {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]/g, '').normalize('NFC').match(/[a-zñ]+/g) ?? [];
}

function looksRandom(w: string): boolean {
  if (/(.)\1{4,}/.test(w)) return true;
  if (w.length < 5) return false;
  return KEYBOARD.test(w) || !/[aeiouy]/.test(w) || /[^aeiouy]{6,}/.test(w) || w.length > 28;
}

export type TextProblem = 'corta' | 'no_se_entiende';

export function textProblem(text: string): TextProblem | null {
  const list = words(text);
  const random = list.filter(looksRandom).length;
  if (list.length && random / list.length > 0.25) return 'no_se_entiende';
  if (list.length < MIN_WORDS) return 'corta';
  if (new Set(list).size / Math.min(list.length, 40) < 0.4) return 'no_se_entiende';
  if (list.filter((w) => COMMON.has(w)).length / list.length < 0.12) return 'no_se_entiende';
  return null;
}

export function wordCount(text: string): number {
  return words(text).length;
}
