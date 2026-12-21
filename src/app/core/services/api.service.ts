import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AddressSuggestion, AddressSuggestionResponse } from '../models/store.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  get<T>(url: string) {
    return this.http.get<T>(`${this.baseUrl}${url}`);
  }

  post<T>(url: string, data: any) {
    // console.log("url : ", url)
    // console.log("data", data)

    // console.log(`complete backend req url : ${this.baseUrl}${url}`)

    return this.http.post<T>(`${this.baseUrl}${url}`, data);
  }

  put<T>(url: string, data: any) {
    return this.http.put<T>(`${this.baseUrl}${url}`, data);
  }

  delete<T>(url: string) {
    return this.http.delete<T>(`${this.baseUrl}${url}`);
  }

  patch<T>(url: string, data: any) {
    return this.http.patch<T>(`${this.baseUrl}${url}`, data);
  }

  getAddressSuggestions(query: string): Observable<AddressSuggestion[]> {
    const cleaned = (query || '').trim();
    if (cleaned.length < 3) {
      return of([]);
    }
    return this.get<AddressSuggestionResponse>(
      `/store/address-suggestions?q=${encodeURIComponent(cleaned)}`
    ).pipe(
      catchError(() => of({ success: false, data: [] as AddressSuggestion[] })),
      map(res => res?.data || [])
    );
  }
}