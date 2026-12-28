import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { User } from './models';

/** The token lives in memory only: reloading the page signs the user out. */
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  token: string | null = null;
  readonly user = signal<User | null>(null);

  login(email: string, password: string) {
    return this.http.post<{ token: string; user: User }>('/api/auth/login', { email, password }).pipe(
      tap((response) => {
        this.token = response.token;
        this.user.set(response.user);
      }),
    );
  }

  logout() {
    this.token = null;
    this.user.set(null);
  }
}

/** Adds the token to API calls, and returns to the login page when it is no longer valid. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.token;
  if (!token) return next(request);
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        auth.logout();
        router.navigateByUrl('/login');
      }
      return throwError(() => error);
    }),
  );
};

export const signedIn: CanActivateFn = () => (inject(Auth).token ? true : inject(Router).parseUrl('/login'));

/** The message of the API's problem document, or a general one. */
export function messageOf(error: HttpErrorResponse): string {
  return error.error?.detail ?? 'The server cannot be reached. Try again.';
}
