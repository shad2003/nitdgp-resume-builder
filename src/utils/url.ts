/**
 * Normalize a user-supplied URL so missing protocols become `https://...`.
 * Empty strings stay empty.
 */
export function normalizeUrl(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}
