export interface Company {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  pincode: string;
  is_active: boolean;
  created_by?: string | null;
  created_on?: string;
  updated_on?: string;
}

export interface CompanyListResponse {
  success: boolean;
  data: Company[];
  total: number;
}

export interface OnboardCompanyAdminPayload {
  name: string;
  email: string;
  mobile_number: string;
  password: string;
}

export interface OnboardCompanyPayload {
  name: string;
  address: string;
  city: string;
  pincode: string;
  users: OnboardCompanyAdminPayload[];
}

export interface OnboardCompanyResponse {
  success: boolean;
  message: string;
  data: Company[];
}

export interface UpdateCompanyResponse {
  success: boolean;
  message: string;
  data: Company;
}

export interface MonthlyTrendPoint {
  month: number;
  label: string;
  count: number;
}

export interface CompanyStats {
  total: number;
  active: number;
  inactive: number;
  current_month: {
    label: string;
    month: number;
    year: number;
    count: number;
  };
  selected_year: number;
  available_years: number[];
  monthly_trend: MonthlyTrendPoint[];
}

export interface CompanyStatsResponse {
  success: boolean;
  data: CompanyStats;
}
