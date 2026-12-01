export interface AuditLog {
  id: string;
  actor_id?: string | null;
  actor_name?: string | null;
  actor_email?: string | null;
  actor_role?: string | null;
  level: 'PLATFORM' | 'COMPANY';
  company_id?: string | null;
  store_id?: string | null;
  module: string;
  action: string;
  entity_id?: string | null;
  http_method?: string | null;
  endpoint?: string | null;
  outcome: 'SUCCESS' | 'FAILED';
  failure_stage: string;
  http_status: number;
  message: string;
  payload?: any;
  created_on?: string;
}

export interface AuditLogListResponse {
  success: boolean;
  data: AuditLog[];
  total: number;
}
