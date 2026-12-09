import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import {PermissionListResponse,RoleItem,RoleListResponse,RoleMutationResponse,RolePayload} from '../models/role.model';

@Injectable({
  providedIn: 'root'
})
export class RolesService {
  constructor(private apiService: ApiService) {}

  getRoles(params: {
    page?: number;
    limit?: number;
    scope?: string;
    search?: string;
    orderBy?: string;
  } = {}): Observable<RoleListResponse> {
    const query: string[] = [];
    if (params.page) query.push(`__page=${params.page}`);
    if (params.limit) query.push(`__limit=${params.limit}`);
    if (params.scope && params.scope !== 'ALL') {
      query.push(`__scope__equal=${encodeURIComponent(params.scope)}`);
    }
    if (params.search && params.search.trim()) {
      query.push(`__name__contains=${encodeURIComponent(params.search.trim())}`);
    }
    if (params.orderBy) {
      query.push(`__order_by=${encodeURIComponent(params.orderBy)}`);
    }

    const url = `/role${query.length ? '?' + query.join('&') : ''}`;
    return this.apiService.get<RoleListResponse>(url).pipe(
      catchError(err => {
        if (err?.status === 404) {
          return of({ success: true, data: [], total: 0 });
        }
        return throwError(() => err);
      })
    );
  }

  getRoleById(id: string): Observable<RoleItem> {
    return this.apiService.get<RoleItem>(`/role/${id}`);
  }

  getPermissions(): Observable<PermissionListResponse> {
    return this.apiService.get<PermissionListResponse>('/permission?__limit=100&__order_by=module').pipe(
      catchError(err => {
        if (err?.status === 404) {
          return of({ success: true, data: [], total: 0 });
        }
        return throwError(() => err);
      })
    );
  }

  createRole(payload: RolePayload): Observable<RoleMutationResponse> {
    return this.apiService.post<RoleMutationResponse>('/role', payload);
  }

  updateRole(id: string, payload: Partial<RolePayload>): Observable<RoleMutationResponse> {
    return this.apiService.patch<RoleMutationResponse>(`/role/${id}`, payload);
  }

  deleteRole(id: string): Observable<{ success: boolean; message: string }> {
    return this.apiService.delete<{ success: boolean; message: string }>(`/role/${id}`);
  }

  getRoleUserCounts(): Observable<{ success: boolean; data: Record<string, number> }> {
    return this.apiService.get<{ success: boolean; data: Record<string, number> }>('/role/user-counts').pipe(
      catchError(() => of({ success: true, data: {} }))
    );
  }
}
