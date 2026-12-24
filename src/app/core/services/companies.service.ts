import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import {
  Company,
  CompanyListResponse,
  CompanyStatsResponse,
  OnboardCompanyPayload,
  OnboardCompanyResponse,
  UpdateCompanyResponse
} from '../models/company.model';

@Injectable({
  providedIn: 'root'
})
export class CompaniesService {
  constructor(private apiService: ApiService) {}

  getCompanies(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    orderBy?: string;
  } = {}): Observable<CompanyListResponse> {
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
    query.push(`__order_by=${encodeURIComponent(params.orderBy || '-created_on')}`);

    const url = `/companies${query.length ? '?' + query.join('&') : ''}`;
    return this.apiService.get<CompanyListResponse>(url).pipe(
      catchError(err => {
        if (err?.status === 404) {
          return of({ success: true, data: [], total: 0 });
        }
        return throwError(() => err);
      })
    );
  }

  getCompanyById(id: string): Observable<Company> {
    return this.apiService.get<Company>(`/companies/${id}`);
  }

  createCompany(payload: OnboardCompanyPayload): Observable<OnboardCompanyResponse> {
    return this.apiService.post<OnboardCompanyResponse>('/companies', payload);
  }

  updateCompany(
    id: string,
    payload: { name?: string; address?: string; city?: string; pincode?: string }
  ): Observable<UpdateCompanyResponse> {
    return this.apiService.patch<UpdateCompanyResponse>(`/companies/${id}`, payload);
  }

  updateCompanyStatus(id: string, is_active: boolean): Observable<UpdateCompanyResponse> {
    return this.apiService.patch<UpdateCompanyResponse>(`/companies/${id}`, { is_active });
  }

  getCompanyStats(year?: number): Observable<CompanyStatsResponse> {
    const query = year ? `?year=${year}` : '';
    return this.apiService.get<CompanyStatsResponse>(`/companies/stats${query}`);
  }
}
