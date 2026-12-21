import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import {
  CreateRiderPayload,
  RiderItem,
  RiderListResponse,
  RiderMutationResponse,
  RiderStoreActionPayload,
  RiderStoreMutationResponse,
  UpdateRiderPayload
} from '../models/rider.model';

@Injectable({
  providedIn: 'root'
})
export class RidersService {
  constructor(private apiService: ApiService) {}

  getRiders(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    orderBy?: string;
  } = {}): Observable<RiderListResponse> {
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

    const url = `/rider${query.length ? '?' + query.join('&') : ''}`;
    return this.apiService.get<RiderListResponse>(url).pipe(
      catchError(err => {
        if (err?.status === 404) {
          return of({ success: true, data: [], total: 0 });
        }
        return throwError(() => err);
      })
    );
  }

  getRiderById(id: string): Observable<RiderItem> {
    return this.apiService.get<RiderItem>(`/rider/${id}`);
  }

  createRider(payload: CreateRiderPayload): Observable<RiderMutationResponse> {
    return this.apiService.post<RiderMutationResponse>('/rider', payload);
  }

  updateRider(id: string, payload: UpdateRiderPayload): Observable<RiderMutationResponse> {
    return this.apiService.patch<RiderMutationResponse>(`/rider/${id}`, payload);
  }

  updateRiderStatus(id: string, is_active: boolean): Observable<RiderMutationResponse> {
    return this.apiService.patch<RiderMutationResponse>(`/rider/${id}`, { is_active });
  }

  assignStoreToRider(riderId: string, storeId: string): Observable<RiderStoreMutationResponse> {
    const payload: RiderStoreActionPayload = {
      __action: 'add',
      rider_id: riderId,
      store_id: storeId
    };
    return this.apiService.post<RiderStoreMutationResponse>('/rider_store', payload);
  }

  removeStoreFromRider(riderId: string, storeId: string): Observable<RiderStoreMutationResponse> {
    const payload: RiderStoreActionPayload = {
      __action: 'remove',
      rider_id: riderId,
      store_id: storeId
    };
    return this.apiService.post<RiderStoreMutationResponse>('/rider_store', payload);
  }
}
