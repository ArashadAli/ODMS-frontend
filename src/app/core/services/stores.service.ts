import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ApiService } from './api.service';
import {
  AddressSuggestion,
  AddressSuggestionResponse,
  CreateStorePayload,
  StoreItem,
  StoreListResponse,
  StoreMutationResponse,
  UpdateStorePayload,
  UserStoreActionPayload,
  UserStoreMutationResponse
} from '../models/store.model';

@Injectable({
  providedIn: 'root'
})
export class StoresService {
  constructor(private apiService: ApiService) {}

  getStores(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    orderBy?: string;
  } = {}): Observable<StoreListResponse> {
    const query: string[] = [];
    if (params.page) query.push(`__page=${params.page}`);
    if (params.limit) query.push(`__limit=${params.limit}`);
    if (params.status === 'ACTIVE') {
      query.push('__is_active__bool=true');
    } else if (params.status === 'INACTIVE') {
      query.push('__is_active__bool=false');
    }
    if (params.search && params.search.trim()) {
      query.push(`__name__contains=${encodeURIComponent(params.search.trim())}`);
    }
    if (params.orderBy) {
      query.push(`__order_by=${encodeURIComponent(params.orderBy)}`);
    }

    const url = `/store${query.length ? '?' + query.join('&') : ''}`;
    return this.apiService.get<StoreListResponse>(url).pipe(
      catchError(err => {
        if (err?.status === 404) {
          return of({ success: true, data: [], total: 0 });
        }
        return throwError(() => err);
      })
    );
  }

  getStoreById(id: string): Observable<StoreItem> {
    return this.apiService.get<StoreItem>(`/store/${id}`);
  }

  createStore(payload: CreateStorePayload): Observable<StoreMutationResponse> {
    return this.apiService.post<StoreMutationResponse>('/store', payload);
  }

  updateStore(id: string, payload: UpdateStorePayload): Observable<StoreMutationResponse> {
    return this.apiService.patch<StoreMutationResponse>(`/store/${id}`, payload);
  }

  updateStoreStatus(id: string, is_active: boolean): Observable<StoreMutationResponse> {
    return this.apiService.patch<StoreMutationResponse>(`/store/${id}`, { is_active });
  }

  assignUserToStore(storeId: string, userId: string): Observable<UserStoreMutationResponse> {
    const payload: UserStoreActionPayload = {
      __action: 'add',
      user_id: userId,
      store_id: storeId
    };
    return this.apiService.post<UserStoreMutationResponse>('/user_store', payload);
  }

  assignUsersToStore(storeId: string, userIds: string[]): Observable<UserStoreMutationResponse> {
    const payload: UserStoreActionPayload[] = userIds.map(user_id => ({
      __action: 'add',
      user_id,
      store_id: storeId
    }));
    return this.apiService.post<UserStoreMutationResponse>('/user_store', payload);
  }

  removeUserFromStore(storeId: string, userId: string): Observable<UserStoreMutationResponse> {
    const payload: UserStoreActionPayload = {
      __action: 'remove',
      user_id: userId,
      store_id: storeId
    };
    return this.apiService.post<UserStoreMutationResponse>('/user_store', payload);
  }

  getAddressSuggestions(query: string): Observable<AddressSuggestion[]> {
    const cleaned = (query || '').trim();
    if (cleaned.length < 3) {
      return of([]);
    }
    return this.apiService
      .get<AddressSuggestionResponse>(`/store/address-suggestions?q=${encodeURIComponent(cleaned)}`)
      .pipe(
        catchError(() => of({ success: false, data: [] as AddressSuggestion[] })),
        map(res => res?.data || [])
      );
  }
}
