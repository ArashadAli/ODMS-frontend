export interface DashboardStoreSummary {
  id: string;
  name: string;
  code: string;
  city: string;
  is_active: boolean;
  created_on?: string | null;
}

export interface DashboardRiderSummary {
  id: string;
  name: string;
  mobile_number: string;
  vehicle_type: string;
  is_active: boolean;
  is_open: boolean;
  store_count: number;
  created_on?: string | null;
}

export interface CompanyDashboardStats {
  scope?: 'GLOBAL' | 'COMPANY' | 'STORE' | null;
  stores: {
    total: number;
    active: number;
    inactive: number;
    recent: DashboardStoreSummary[];
  } | null;
  riders: {
    total: number;
    active: number;
    inactive: number;
    open: number;
    store_linked: number;
    recent: DashboardRiderSummary[];
  } | null;
  users: {
    total: number;
    active: number;
    inactive: number;
  } | null;
  roles: {
    total: number;
  } | null;
}

export interface DashboardResponse {
  success: boolean;
  data: CompanyDashboardStats;
}
