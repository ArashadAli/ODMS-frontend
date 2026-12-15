export interface RoleLike {
  name: string;
  is_system?: boolean;
  scope?: string;
}

export function formatLabel(value?: string | null, fallback = '—'): string {
  const cleaned = (value || '').trim();
  if (!cleaned) return fallback;
  return cleaned
    .split('_')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function formatRoleName(
  role?: RoleLike | string | null,
  fallback = 'Unassigned'
): string {
  if (!role) return fallback;
  if (typeof role === 'string') {
    return formatLabel(role, fallback);
  }
  return role.is_system ? formatLabel(role.name, fallback) : (role.name || fallback);
}

export function formatRoleWithScope(
  role?: RoleLike | null,
  fallback = 'Unassigned'
): string {
  if (!role) return fallback;
  const label = formatRoleName(role, fallback);
  return role.scope ? `${label} (${role.scope})` : label;
}

export function getInitials(
  name?: string | null,
  fallbackText?: string | null
): string {
  const src = (name || fallbackText || 'U').trim();
  const parts = src.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

export function getScopeBadgeClass(scope?: string | null): string {
  switch (scope) {
    case 'GLOBAL':
      return 'bg-purple-50 text-purple-700 ring-purple-600/20';
    case 'STORE':
      return 'bg-amber-50 text-amber-700 ring-amber-600/20';
    default:
      return 'bg-blue-50 text-blue-700 ring-blue-600/20';
  }
}
