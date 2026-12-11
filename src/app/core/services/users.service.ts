import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import {CompanyUser,CreateUserPayload,UpdateUserPayload,UserListResponse,UserMutationResponse} from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  constructor(private apiService: ApiService) {}

  getUsers(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    orderBy?: string;
  } = {}): Observable<UserListResponse> {
    const query: string[] = [];
    if (params.page) query.push(`__page=${params.page}`);
    if (params.limit) query.push(`__limit=${params.limit}`);
    if (params.status === 'ACTIVE') {
      query.push('__active__bool=true');
    } else if (params.status === 'INACTIVE') {
      query.push('__active__bool=false');
    }
    if (params.search && params.search.trim()) {
      query.push(`__name__contains=${encodeURIComponent(params.search.trim())}`);
    }
    if (params.orderBy) {
      query.push(`__order_by=${encodeURIComponent(params.orderBy)}`);
    }

    const url = `/user${query.length ? '?' + query.join('&') : ''}`;
    return this.apiService.get<UserListResponse>(url).pipe(
      catchError(err => {
        if (err?.status === 404) {
          return of({ success: true, data: [], total: 0 });
        }
        return throwError(() => err);
      })
    );
  }

  getUserById(id: string): Observable<CompanyUser> {
    return this.apiService.get<CompanyUser>(`/user/${id}`);
  }

  createUser(payload: CreateUserPayload): Observable<UserMutationResponse> {
    return this.apiService.post<UserMutationResponse>('/user', payload);
  }

  updateUser(id: string, payload: UpdateUserPayload): Observable<UserMutationResponse> {
    return this.apiService.patch<UserMutationResponse>(`/user/${id}`, payload);
  }

  updateUserStatus(id: string, active: boolean): Observable<UserMutationResponse> {
    return this.apiService.patch<UserMutationResponse>(`/user/${id}`, { active });
  }
}
