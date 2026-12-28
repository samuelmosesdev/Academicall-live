import { canonicalStudentPath } from './programmeRoute.js';
export function notificationTime(value) {
  const time = value?.seconds != null ? value.seconds * 1000 : new Date(value || 0).getTime();
  return Number.isFinite(time) ? time : 0;
}
export function notificationDestination(item, role) {
  const value = item?.data?.link || item?.link;
  if (typeof value === 'string' && /^\/(?!\/)/.test(value) && !Array.from(value).some(char => char === '\\' || char.charCodeAt(0) <= 32)) return canonicalStudentPath(value);
  return role === 'aspirant' ? '/house' : '/programme';
}
