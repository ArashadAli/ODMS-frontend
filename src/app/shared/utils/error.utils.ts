export function formatApiError(
  err: any,
  fallback = 'Request failed. Please check your inputs.'
): string {
  const msg = err?.error?.message;
  if (!msg) return fallback;
  return typeof msg === 'string' ? msg : JSON.stringify(msg);
}
