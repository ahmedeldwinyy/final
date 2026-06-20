import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard = (expectedRoles?: string[]): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const user = authService.currentUser();

    if (!user) {
      router.navigate(['/login']);
      return false;
    }

    if (expectedRoles && !expectedRoles.includes(user.role)) {
      // Redirect to correct dashboard based on actual role
      const redirectPath = user.role === 'admin' ? '/admin-dashboard' 
                         : user.role === 'doctor' ? '/doctor-dashboard' 
                         : '/qa-dashboard';
      router.navigate([redirectPath]);
      return false;
    }

    return true;
  };
};
