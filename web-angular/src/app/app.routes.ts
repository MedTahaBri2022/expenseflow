import { Routes } from '@angular/router';
import { signedIn } from './auth';
import { LoginPage } from './login-page';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  {
    path: 'claims',
    canActivate: [signedIn],
    loadComponent: () => import('./claims-page').then((m) => m.ClaimsPage),
  },
  {
    path: 'claims/:id',
    canActivate: [signedIn],
    loadComponent: () => import('./claim-page').then((m) => m.ClaimPage),
  },
  { path: '**', redirectTo: 'claims' },
];
