export interface Company {
  id: string;
  name: string;
  code: string;
  address: string;
  status: 'ACTIVE' | 'INACTIVE';
  created_by?: string | null;
  created_on?: string;
  updated_on?: string;
}

export interface CompanyListResponse {
  success: boolean;
  data: Company[];
  total: number;
}

export interface OnboardCompanyPayload {
  name: string;
  address: string;
  admin_name: string;
  admin_email: string;
  admin_mobile: string;
  admin_password: string;
}

export interface OnboardCompanyResponse {
  success: boolean;
  message: string;
  data: {
    company: Company;
    company_admin: {
      id: string;
      name: string;
      email: string;
      mobile_number: string;
      company_id: string;
    };
  };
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
