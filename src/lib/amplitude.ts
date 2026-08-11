import * as amplitude from '@amplitude/analytics-browser';

let initialized = false;

export function initAmplitude() {
  if (initialized || typeof window === 'undefined') return;
  const key = import.meta.env.PUBLIC_AMPLITUDE_WEB_KEY;
  console.log('[Amplitude] initAmplitude called — key present:', !!key);
  if (!key) return;
  amplitude.init(key, { defaultTracking: false });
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
