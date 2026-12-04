import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import { AuditLogListResponse } from '../models/audit-log.model';

@Injectable({
  providedIn: 'root'
})
export class AuditLogsService {
  constructor(private apiService: ApiService) {}

  getLogs(params: {
    page?: number;
    limit?: number;
    outcome?: string;
    module?: string;
    failureStage?: string;
    search?: string;
    orderBy?: string;
  } = {}): Observable<AuditLogListResponse> {
    const query: string[] = [];
    if (params.page) query.push(`__page=${params.page}`);
    if (params.limit) query.push(`__limit=${params.limit}`);
    if (params.outcome && params.outcome !== 'ALL') {
      query.push(`__outcome__equal=${encodeURIComponent(params.outcome)}`);
    }
    if (params.module && params.module !== 'ALL') {
      query.push(`__module__equal=${encodeURIComponent(params.module)}`);
    }
    if (params.failureStage && params.failureStage !== 'ALL') {
      query.push(`__failure_stage__equal=${encodeURIComponent(params.failureStage)}`);
    }
    if (params.search && params.search.trim()) {
      query.push(`__action__contains=${encodeURIComponent(params.search.trim())}`);
    }
    if (params.orderBy) {
      query.push(`__order_by=${encodeURIComponent(params.orderBy)}`);
    }

    const url = `/logs${query.length ? '?' + query.join('&') : ''}`;
    return this.apiService.get<AuditLogListResponse>(url).pipe(
      catchError(err => {
        if (err?.status === 404) {
          return of({ success: true, data: [], total: 0 });
        }
        return throwError(() => err);
      })
    );
  }
}
