export interface RiderAssignedStore {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
}

export interface RiderItem {
  id: string;
  company_id: string;
  name: string;
  mobile_number: string;
  email?: string | null;
  vehicle_type: string;
  vehicle_number: string;
  is_active: boolean;
  created_by?: string | null;
  created_on?: string;
  updated_on?: string;
  stores: RiderAssignedStore[];
}

export interface RiderListResponse {
  success: boolean;
  data: RiderItem[];
  total: number;
}

export interface RiderMutationResponse {
  success: boolean;
  message?: string;
  data: RiderItem | RiderItem[];
}

export interface CreateRiderPayload {
  name: string;
  mobile_number: string;
  email?: string | null;
  vehicle_type: string;
  vehicle_number: string;
  store_ids?: string[];
}

export interface UpdateRiderPayload {
  name?: string;
  mobile_number?: string;
  email?: string | null;
  vehicle_type?: string;
  vehicle_number?: string;
  is_active?: boolean;
  store_ids?: string[];
}

export interface RiderStoreActionPayload {
  __action: 'add' | 'remove';
  rider_id: string;
  store_id: string;
}

export interface RiderStoreMutationResponse {
  success: boolean;
  message?: string;
  data: RiderStoreActionPayload[];
}
