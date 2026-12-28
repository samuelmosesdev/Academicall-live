import { subscribe } from './realtime';
import { STUDENT_NOTIFICATIONS_UPDATED_EVENT } from './api';
/** Poll even while SSE is live: some existing broadcast writers do not emit events. */
export function watchNotifications(refresh) {
  const offs = ['notification', 'reconnected', 'poll'].map(type => subscribe(type, refresh));
  window.addEventListener(STUDENT_NOTIFICATIONS_UPDATED_EVENT, refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('online', refresh);
  const timer = setInterval(refresh, 30000);
  return () => {
    offs.forEach(off => off()); clearInterval(timer);
    window.removeEventListener(STUDENT_NOTIFICATIONS_UPDATED_EVENT, refresh);
    window.removeEventListener('focus', refresh); window.removeEventListener('online', refresh);
  };
}
