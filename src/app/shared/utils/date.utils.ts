const DEFAULT_LOCALE = 'en-IN';

export function formatDate(value?: string | Date | null, fallback = '—'): string {
  if (!value) return fallback;
  const parsed = value instanceof Date ? value : new Date(value);
  if (isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString(DEFAULT_LOCALE, {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatDateTime(value?: string | Date | null, fallback = '—'): string {
  if (!value) return fallback;
  const parsed = value instanceof Date ? value : new Date(value);
  if (isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleString(DEFAULT_LOCALE, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}
