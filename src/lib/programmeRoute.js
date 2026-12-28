/** Canonical student destination; academic catalogue/API department paths are unrelated. */
export function canonicalStudentPath(path) {
  return String(path || '').replace(/^\/(?:dashboard\/)?department(?=\/|[?#]|$)/, '/programme');
}
