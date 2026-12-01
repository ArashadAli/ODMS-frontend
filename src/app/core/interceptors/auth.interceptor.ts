import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { CustomToastService } from '../services/toast.service';

@Injectable()
export class CredentialsInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem('auth_token');
    const authReq = req.clone({
      withCredentials: true,
      setHeaders: token ? { Authorization: `Bearer ${token}` } : {}
    });
    return next.handle(authReq);
  }
}

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private router: Router,
    private toastService: CustomToastService
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        const rawMessage = error.error?.message;
        const message = typeof rawMessage === 'string'
          ? rawMessage
          : (rawMessage ? JSON.stringify(rawMessage) : 'Something went wrong. Please try again.');

        switch (error.status) {
          case 400:
            this.toastService.error(message, 'Bad Request');
            break;
          case 401:
            localStorage.removeItem('auth_token');
            this.toastService.error(message || 'Please login again.', 'Unauthorized');
            this.router.navigate(['/login']);
            break;
          case 403:
            this.toastService.error(message || 'You do not have permission.', 'Access Denied');
            break;
          case 404:
            if (message !== 'No Resource Found') {
              this.toastService.error(message, 'Not Found');
            }
            break;
          case 409:
            this.toastService.error(message, 'Conflict');
            break;
          case 422:
            this.toastService.error(message, 'Validation Error');
            break;
          case 500:
            this.toastService.error(message, 'Server Error');
            break;
          case 0:
            this.toastService.error('Unable to connect to the server.', 'Network Error');
            break;
          default:
            this.toastService.error(message, 'Error');
            break;
        }
        return throwError(() => error);
      })
    );
  }
}
