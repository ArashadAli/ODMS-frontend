import { RoleScope } from './role.model';

export interface UserRoleSummary {
  id: string;
  name: string;
  scope: RoleScope;
  is_system: boolean;
}

export interface UserManagerSummary {
  id: string;
  name: string;
  email: string;
}

export interface CompanyUser {
  id: string;
  name: string;
  email: string;
  mobile_number: string;
  active: boolean;
  company_id?: string | null;
  manager_id?: string | null;
  manager?: UserManagerSummary | null;
  created_by?: string | null;
  created_on?: string;
  roles: UserRoleSummary[];
}

export interface UserListResponse {
  success: boolean;
  data: CompanyUser[];
  total: number;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  mobile_number: string;
  password: string;
  role_id: string;
  manager_id?: string | null;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  mobile_number?: string;
  role_id?: string;
  manager_id?: string | null;
  active?: boolean;
}

export interface UserMutationResponse {
  success: boolean;
  message: string;
  data: CompanyUser | CompanyUser[];
}
