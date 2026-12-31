import { trackEvent } from '@/lib/analytics';
import { trackTest } from '@/lib/opinion-test';

/** Se mandó una opinión (con cuenta o sin cuenta). No se envía el texto. */
export function trackOpinionSent(subjectId: number, withAccount: boolean) {
  trackEvent('opinion_enviada', { subject_id: subjectId, con_cuenta: withAccount });
  trackTest('opino');
}

export function trackSignUp() {
  trackEvent('sign_up', { method: 'email' });
  trackTest('creo_cuenta');
}
