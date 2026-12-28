import { DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, EMPTY, map, merge, startWith, Subject, switchMap } from 'rxjs';
import { messageOf } from './auth';
import { Page, STATUSES } from './models';

@Component({
  selector: 'app-claims-page',
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink],
  template: `
    <h1>Expense claims</h1>
    <form class="filters" [formGroup]="filters">
      <input type="search" formControlName="q" placeholder="Search a title" aria-label="Search a title" />
      <select formControlName="status" aria-label="Status">
        <option value="">All statuses</option>
        @for (status of statuses; track status) {
          <option [value]="status">{{ status }}</option>
        }
      </select>
    </form>
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
    @if (page(); as p) {
      <table>
        <thead>
          <tr><th>Title</th><th>Employee</th><th>Status</th><th class="amount">Total (MAD)</th></tr>
        </thead>
        <tbody>
          @for (claim of p.content; track claim.id) {
            <tr>
              <td><a [routerLink]="['/claims', claim.id]">{{ claim.title }}</a></td>
              <td>{{ claim.owner.fullName }}</td>
              <td>{{ claim.status }}</td>
              <td class="amount">{{ claim.total | number: '1.2-2' }}</td>
            </tr>
          } @empty {
            <tr><td colspan="4">No claim matches.</td></tr>
          }
        </tbody>
      </table>
      <div class="actions">
        <button [disabled]="p.page === 0" (click)="goTo.next(p.page - 1)">Previous</button>
        <button [disabled]="p.page + 1 >= p.totalPages" (click)="goTo.next(p.page + 1)">Next</button>
        <span>{{ p.totalElements }} claims</span>
      </div>
    }
  `,
})
export class ClaimsPage {
  private readonly http = inject(HttpClient);
  readonly statuses = STATUSES;
  readonly page = signal<Page | null>(null);
  readonly error = signal('');
  readonly goTo = new Subject<number>();
  readonly filters = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // A changed filter goes back to the first page. switchMap drops the reply
    // of an older search, so results never arrive in the wrong order.
    const filterChanged = this.filters.valueChanges.pipe(debounceTime(250), map(() => 0));
    merge(filterChanged, this.goTo)
      .pipe(startWith(0), switchMap((page) => this.load(page)), takeUntilDestroyed())
      .subscribe((result) => {
        this.error.set('');
        this.page.set(result);
      });
  }

  private load(page: number) {
    const { q, status } = this.filters.getRawValue();
    const params = { page, size: 10, ...(q && { q }), ...(status && { status }) };
    return this.http.get<Page>('/api/claims', { params }).pipe(
      catchError((error) => {
        this.error.set(messageOf(error));
        return EMPTY;
      }),
    );
  }
}
