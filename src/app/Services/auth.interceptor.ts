import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { AlertService } from './alert.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const alertService = inject(AlertService);
  const router = inject(Router);
  const token = authService.getToken();

  // Attach token and bypass ngrok browser warning for all API requests
  let clonedReq = req;
  if (req.url.includes('/api/v1/')) {
    const headers: { [key: string]: string } = {
      'ngrok-skip-browser-warning': 'true'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    clonedReq = req.clone({ setHeaders: headers });
  }

  return next(clonedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Clear all stored session data
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        authService.currentUser.set(null);

        // Show friendly message instead of raw backend error
        alertService.showAlert('Your session has expired. Please log in again.', 'danger', 6000);

        // Redirect to login
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};
