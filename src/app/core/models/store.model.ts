export interface StoreAssignedUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
}

export interface StoreItem {
  id: string;
  company_id: string;
  name: string;
  category?: string | null;
  contact_number: string;
  email?: string | null;
  city: string;
  pincode: string;
  full_address: string;
  code: string;
  is_active: boolean;
  created_by?: string | null;
  created_on?: string;
  updated_on?: string;
  users: StoreAssignedUser[];
}

export interface StoreListResponse {
  success: boolean;
  data: StoreItem[];
  total: number;
}

export interface StoreMutationResponse {
  success: boolean;
  message?: string;
  data: StoreItem | StoreItem[];
}

export interface CreateStorePayload {
  name: string;
  category?: string | null;
  contact_number: string;
  email?: string | null;
  city: string;
  pincode: string;
  full_address: string;
  user_ids?: string[];
}

export interface UpdateStorePayload {
  name?: string;
  category?: string | null;
  contact_number?: string;
  email?: string | null;
  city?: string;
  pincode?: string;
  full_address?: string;
  is_active?: boolean;
}

export interface UserStoreActionPayload {
  __action: 'add' | 'remove';
  user_id: string;
  store_id: string;
}

export interface UserStoreMutationResponse {
  success: boolean;
  message?: string;
  data: UserStoreActionPayload[];
}

export interface AddressSuggestion {
  full_address: string;
  city: string;
  pincode: string;
  state?: string;
}

export interface AddressSuggestionResponse {
  success: boolean;
  data: AddressSuggestion[];
}
