import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  ResetPasswordRequest,
  ResetPasswordResponse,
  UserProfile
} from './auth.models';

const ACCESS_TOKEN_KEY = 'cp_access_token';
const USER_PROFILE_KEY = 'cp_user_profile';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _accessToken = signal<string | null>(localStorage.getItem(ACCESS_TOKEN_KEY));
  private readonly _user = signal<UserProfile | null>(this.readStoredProfile());
  private readonly _justLoggedInWithPassword = signal(false);

  readonly accessToken = this._accessToken.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this._accessToken() && this._user()));
  readonly permissions = computed(() => this._user()?.permissions ?? []);

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiBaseUrl}/auth/login`, request).pipe(
      tap((response) => {
        this.persistSession(response);
        this._justLoggedInWithPassword.set(true);
      })
    );
  }

  requestPasswordReset(request: ForgotPasswordRequest): Observable<ForgotPasswordResponse> {
    return this.http.post<ForgotPasswordResponse>(`${environment.apiBaseUrl}/auth/forgot-password`, request);
  }

  resetPassword(request: ResetPasswordRequest): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>(`${environment.apiBaseUrl}/auth/reset-password`, request);
  }

  consumePasswordLoginFlag(): boolean {
    const pending = this._justLoggedInWithPassword();
    if (pending) {
      this._justLoggedInWithPassword.set(false);
    }
    return pending;
  }

  completeExternalLogin(response: AuthResponse): void {
    this._justLoggedInWithPassword.set(false);
    this.persistSession(response);
  }

  refreshProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${environment.apiBaseUrl}/auth/me`).pipe(
      tap((profile) => {
        this._user.set(profile);
        localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
      })
    );
  }

  logout(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(USER_PROFILE_KEY);
    this._accessToken.set(null);
    this._user.set(null);
    this._justLoggedInWithPassword.set(false);
    void this.router.navigate(['/auth/login']);
  }

  getMinistryIdByCode(code: string): string | null {
    const match = this._user()?.ministries.find(
      (m) => m.ministryCode?.toLowerCase() === code.toLowerCase() && m.ministryId
    );
    return match?.ministryId ?? null;
  }

  private persistSession(response: AuthResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(response.user));
    this._accessToken.set(response.accessToken);
    this._user.set(response.user);
  }

  private readStoredProfile(): UserProfile | null {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      localStorage.removeItem(USER_PROFILE_KEY);
      return null;
    }
  }
}
