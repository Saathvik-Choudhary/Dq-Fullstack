import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SetupService } from './setup.service';
import { map, catchError, of } from 'rxjs';

export const setupGuard: CanActivateFn = () => {
  const setupService = inject(SetupService);
  const router = inject(Router);

  return setupService.getStatus().pipe(
    map((status) => {
      if (status.configured) {
        return true;
      }
      return router.createUrlTree(['/setup']);
    }),
    catchError(() => {
      return of(router.createUrlTree(['/setup']));
    }),
  );
};
