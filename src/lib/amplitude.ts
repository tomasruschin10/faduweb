import * as amplitude from '@amplitude/analytics-browser';

let initialized = false;

export function initAmplitude(key?: string) {
  if (initialized || typeof window === 'undefined') return;
  // Key passed as prop from .astro (guaranteed build-time replacement).
  // Falls back to import.meta.env for any callers that don't pass it yet.
  const resolvedKey = key || import.meta.env.PUBLIC_AMPLITUDE_WEB_KEY;
  console.log('[Amplitude] initAmplitude called — key present:', !!resolvedKey);
  if (!resolvedKey) return;
  amplitude.init(resolvedKey, { defaultTracking: false });
  initialized = true;
  console.log('[Amplitude] initialized ok');
}

export function identifyUser(userId: number | string) {
  amplitude.setUserId(String(userId));
}

export function track(event: string, properties?: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  amplitude.track(event, properties);
}

export function resetAmplitudeUser() {
  amplitude.reset();
}
