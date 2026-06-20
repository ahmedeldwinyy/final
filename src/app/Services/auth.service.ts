import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../Environments/environment.development';
import { User, UserRole } from '../Models/api-models';
import { AlertService } from './alert.service';
import { Observable, tap, switchMap, of, throwError } from 'rxjs';

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  must_change_password: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = environment.apiUrl;

  currentUser = signal<User | null>(this.getSavedUser());
  isAuthenticated = computed(() => !!this.currentUser());
  private expiryTimer: any;

  constructor() {
    this.autoLogoutOnExpiry();
  }

  login(username: string, password: string): Observable<User> {
    const body = new HttpParams()
      .set('username', username)
      .set('password', password);

    const headers = new HttpHeaders().set('Content-Type', 'application/x-www-form-urlencoded');

    return this.http.post<TokenResponse>(`${this.apiUrl}api/v1/auth/login`, body.toString(), { headers }).pipe(
      switchMap(tokenData => {
        localStorage.setItem('access_token', tokenData.access_token);
        localStorage.setItem('refresh_token', tokenData.refresh_token);

        const decoded = this.decodeToken(tokenData.access_token);
        if (!decoded || !decoded.sub) {
          return throwError(() => new Error('Invalid token payload'));
        }

        // Fetch full user profile using ID from token (sub)
        return this.http.get<User>(`${this.apiUrl}api/v1/users/${decoded.sub}`).pipe(
          tap(user => {
            localStorage.setItem('user', JSON.stringify(user));
            this.currentUser.set(user);
            this.autoLogoutOnExpiry();
          })
        );
      })
    );
  }

  logout(): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  autoLogoutOnExpiry(): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    const token = this.getToken();
    if (!token) return;

    const decoded = this.decodeToken(token);
    if (!decoded || !decoded.exp) return;

    const expiryTime = decoded.exp * 1000; // convert to ms
    const currentTime = Date.now();
    const remainingTime = expiryTime - currentTime;

    if (remainingTime <= 0) {
      this.logout();
    } else {
      this.expiryTimer = setTimeout(() => {
        const alertService = inject(AlertService);
        this.logout();
        alertService.showAlert('Your session has expired. Please log in again.', 'danger', 6000);
      }, remainingTime);
    }
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  private getSavedUser(): User | null {
    const userJson = localStorage.getItem('user');
    if (!userJson) return null;
    try {
      return JSON.parse(userJson) as User;
    } catch {
      return null;
    }
  }

  private decodeToken(token: string): any {
    try {
      const payload = token.split('.')[1];
      const decodedPayload = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decodedPayload);
    } catch (e) {
      console.error('Error decoding token', e);
      return null;
    }
  }

  refreshToken(token: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.apiUrl}api/v1/auth/refresh?refresh_token=${token}`, {});
  }

  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}api/v1/auth/change-password`, {
      current_password: currentPassword,
      new_password: newPassword
    });
  }
}
