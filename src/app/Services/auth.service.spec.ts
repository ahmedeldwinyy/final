import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { environment } from '../../Environments/environment.development';

describe('AuthService', () => {
  let service: AuthService;
  let httpTestingController: HttpTestingController;
  let routerSpy: jasmine.SpyObj<Router>;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    const spy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: spy }
      ]
    });
    service = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    // Clear localStorage before each test
    localStorage.clear();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should request refresh token via POST', () => {
    const mockTokenRes = {
      access_token: 'new-access-token',
      refresh_token: 'new-refresh-token',
      token_type: 'bearer',
      must_change_password: false
    };

    service.refreshToken('old-refresh-token').subscribe(res => {
      expect(res).toEqual(mockTokenRes);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/auth/refresh?refresh_token=old-refresh-token`);
    expect(req.request.method).toBe('POST');
    req.flush(mockTokenRes);
  });

  it('should request password change via POST', () => {
    const mockResponse = { message: 'Password changed successfully' };

    service.changePassword('oldPass123', 'newPass456').subscribe(res => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpTestingController.expectOne(`${apiUrl}api/v1/auth/change-password`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      current_password: 'oldPass123',
      new_password: 'newPass456'
    });
    req.flush(mockResponse);
  });

  it('should store tokens and user profile on successful login', () => {
    // JWT token signature structure with a mocked payload: { "sub": "1" }
    // base64 encoded: eyJzdWIiOiIxIn0
    const mockAccessToken = 'header.eyJzdWIiOiIxIn0.signature';
    const mockRefreshToken = 'refresh-token-123';
    const mockUser = { id: 1, email: 'admin@kfs.edu', full_name: 'Admin User', role: 'admin', is_active: true };

    const mockTokenResponse = {
      access_token: mockAccessToken,
      refresh_token: mockRefreshToken,
      token_type: 'bearer',
      must_change_password: false
    };

    service.login('admin@kfs.edu', 'password123').subscribe(user => {
      expect(user).toEqual(mockUser as any);
      expect(localStorage.getItem('access_token')).toBe(mockAccessToken);
      expect(localStorage.getItem('refresh_token')).toBe(mockRefreshToken);
      expect(JSON.parse(localStorage.getItem('user') || '')).toEqual(mockUser);
    });

    // 1. Assert token exchange post
    const tokenReq = httpTestingController.expectOne(`${apiUrl}api/v1/auth/login`);
    expect(tokenReq.request.method).toBe('POST');
    expect(tokenReq.request.headers.get('Content-Type')).toBe('application/x-www-form-urlencoded');
    tokenReq.flush(mockTokenResponse);

    // 2. Assert subsequent GET user profile call triggered by token decode
    const userReq = httpTestingController.expectOne(`${apiUrl}api/v1/users/1`);
    expect(userReq.request.method).toBe('GET');
    userReq.flush(mockUser);
  });

  it('should clean local storage and navigate on logout', () => {
    localStorage.setItem('access_token', 'access');
    localStorage.setItem('refresh_token', 'refresh');
    localStorage.setItem('user', JSON.stringify({ id: 1 }));
    service.currentUser.set({ id: 1 } as any);

    service.logout();

    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });
});
