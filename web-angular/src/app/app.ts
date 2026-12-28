import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Auth } from './auth';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header>
      <a routerLink="/claims">ExpenseFlow</a>
      @if (auth.user(); as user) {
        <span>{{ user.fullName }} ({{ user.role }}) <button (click)="logout()">Sign out</button></span>
      }
    </header>
    <main><router-outlet /></main>
  `,
})
export class App {
  readonly auth = inject(Auth);
  private readonly router = inject(Router);

  logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
