import { Pipe, PipeTransform } from '@angular/core';
import { formatRoleName, formatRoleWithScope, RoleLike } from '../utils/format.utils';

export type RoleNameFormat = 'name' | 'withScope';

@Pipe({
  name: 'roleName',
  standalone: true,
  pure: true
})
export class RoleNamePipe implements PipeTransform {
  transform(
    role?: RoleLike | string | null,
    format: RoleNameFormat = 'name',
    fallback = 'Unassigned'
  ): string {
    if (format === 'withScope' && role && typeof role !== 'string') {
      return formatRoleWithScope(role, fallback);
    }
    return formatRoleName(role, fallback);
  }
}
