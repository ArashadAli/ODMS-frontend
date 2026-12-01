export interface UserRoleInfo {
  id: string;
  name: string;
  scope?: 'GLOBAL' | 'COMPANY' | 'STORE';
  is_system?: boolean;
}

export interface UserCompanyInfo {
  id: string;
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface User {
  id: string;
  name: string;
  email: string;
  mobile_number?: string;
  company_id?: string | null;
  company?: UserCompanyInfo | null;
  role?: UserRoleInfo | null;
  permissions?: string[];
  store_ids?: string[];
}

export interface CommonResponse {
  success: boolean;
  message: string;
}

export interface LoginResponse {
  id: string;
  company_id: string | null;
  authentication_token: string;
}

export interface ProfileResponse {
  success?: boolean;
  user?: User;
  id?: string;
  name?: string;
  email?: string;
  company?: UserCompanyInfo | null;
  role?: UserRoleInfo | null;
  permissions?: string[];
  store_ids?: string[];
}

export interface LogoutResponse {
  message?: string;
  success?: boolean;
}
