import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

export function permissionGuard(requiredPermission: string): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    return authService.ensureProfileLoaded().pipe(
      map(isAuthenticated => {
        if (!isAuthenticated) {
          router.navigate(['/login']);
          return false;
        }
        if (authService.hasPermission(requiredPermission)) {
          return true;
        }
        router.navigate(['/access-denied']);
        return false;
      }),
      catchError(() => {
        authService.clearUser();
        router.navigate(['/login']);
        return of(false);
      })
    );
  };
}
