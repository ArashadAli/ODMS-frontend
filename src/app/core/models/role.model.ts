export type RoleScope = 'GLOBAL' | 'COMPANY' | 'STORE';

export interface PermissionItem {
  id: string;
  name: string;
  description?: string | null;
  module: string;
  action: string;
  level: 'PLATFORM' | 'COMPANY';
}

export interface RoleItem {
  id: string;
  name: string;
  description?: string | null;
  company_id?: string | null;
  is_system: boolean;
  scope: RoleScope;
  permissions: PermissionItem[];
}

export interface RoleListResponse {
  success: boolean;
  data: RoleItem[];
  total: number;
}

export interface PermissionListResponse {
  success: boolean;
  data: PermissionItem[];
  total: number;
}

export interface RoleMutationResponse {
  success: boolean;
  message: string;
  data: RoleItem | RoleItem[];
}

export interface RolePayload {
  name: string;
  description?: string;
  scope: 'COMPANY' | 'STORE';
  permission_ids: string[];
}
