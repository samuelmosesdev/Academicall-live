/** Only web documents supported by the existing in-app reader may be opened. */
const SUPPORTED = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'txt', 'rtf', 'csv', 'odt', 'ods', 'odp', 'png', 'jpg', 'jpeg', 'gif', 'webp']);
export function readableDocument(item) {
  const raw = item?.fileUrl || item?.url;
  if (!raw) return { error: 'This material has no document attached.' };
  let url;
  try { url = new URL(raw); } catch { return { error: 'This document link is invalid.' }; }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return { error: 'This document link is not supported.' };
  const extension = (value) => String(value || '').split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  const ext = extension(item.fileName) || extension(url.pathname);
  if (!SUPPORTED.has(ext)) return { error: 'This file type cannot be read in the app. Ask the uploader for a PDF or supported document.' };
  return { url: url.href, ext };
}
export function documentReaderPath(item) {
  const { error, url } = readableDocument(item);
  if (error) return null;
  if (item.id) return `/reading-hub/doc/${encodeURIComponent(item.id)}`;
  return `/reading-hub/doc/external?${new URLSearchParams({ url, title: item.title || item.fileName || 'Document' })}`;
}
