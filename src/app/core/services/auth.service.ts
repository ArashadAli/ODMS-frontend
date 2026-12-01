import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { ApiService } from './api.service';
import {LoginResponse, ProfileResponse, LogoutResponse, User} from '../models/auth-response.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();
  private profileLoaded = false;

  constructor(private apiService: ApiService) {}

  get currentUser(): User | null {
    return this.userSubject.value;
  }

  get isSuperAdmin(): boolean {
    return this.currentUser?.role?.name === 'super_admin';
  }

  get roleLabel(): string {
    const roleName = this.currentUser?.role?.name;
    if (!roleName) return 'User';
    return roleName
      .split('_')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  get roleScope(): string {
    return this.currentUser?.role?.scope || 'COMPANY';
  }

  login(credentials: { email: string; password: string }): Observable<User> {
    return this.apiService.post<LoginResponse>('/login/', credentials).pipe(
      tap(res => {
        if (res?.authentication_token) {
          localStorage.setItem('auth_token', res.authentication_token);
        }
      }),
      switchMap(() => this.profile()),
      map(profileRes => {
        const user = this.extractUser(profileRes);
        if (!user) {
          throw new Error('Unable to load user profile');
        }
        this.setUser(user);
        return user;
      })
    );
  }

  profile(): Observable<ProfileResponse> {
    return this.apiService.get<ProfileResponse>('/me');
  }

  logout(): Observable<LogoutResponse> {
    return this.apiService.post<LogoutResponse>('/logout/', {});
  }

  ensureProfileLoaded(): Observable<boolean> {
    if (this.profileLoaded && this.currentUser) {
      return of(true);
    }

    return this.profile().pipe(
      map(response => {
        const user = this.extractUser(response);
        if (user) {
          this.setUser(user);
          return true;
        }
        return false;
      })
    );
  }

  setUser(user: User | null): void {
    this.userSubject.next(user);
    this.profileLoaded = !!user;
  }

  clearUser(): void {
    this.userSubject.next(null);
    this.profileLoaded = false;
    localStorage.removeItem('auth_token');
    localStorage.removeItem('odms_user');
  }

  hasPermission(permission: string): boolean {
    return !!this.currentUser?.permissions?.includes(permission);
  }

  private extractUser(response: ProfileResponse | null | undefined): User | null {
    if (!response) return null;
    const raw: any = (response as any).data || response.user || (response.id ? response : null);
    return raw && raw.id ? (raw as User) : null;
  }
}
