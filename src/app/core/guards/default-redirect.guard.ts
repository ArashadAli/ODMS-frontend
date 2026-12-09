import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

export const defaultRedirectGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.ensureProfileLoaded().pipe(
    map(isAuthenticated => {
      if (!isAuthenticated) {
        return router.createUrlTree(['/login']);
      }
      return router.createUrlTree([authService.getDefaultRoute()]);
    }),
    catchError(() => {
      authService.clearUser();
      return of(router.createUrlTree(['/login']));
    })
  );
};
