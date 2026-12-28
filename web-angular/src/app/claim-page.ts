import { DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { messageOf } from './auth';
import { ClaimAction, ClaimDetail } from './models';

@Component({
  selector: 'app-claim-page',
  imports: [DecimalPipe, ReactiveFormsModule],
  template: `
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    }
    @if (claim(); as c) {
      <h1>{{ c.title }}</h1>
      <p>{{ c.owner.fullName }} · {{ c.status }} · {{ c.total | number: '1.2-2' }} {{ c.currency }}</p>
      <table>
        <thead>
          <tr><th>Date</th><th>Category</th><th>Description</th><th class="amount">Amount</th></tr>
        </thead>
        <tbody>
          @for (item of c.items; track item.id) {
            <tr>
              <td>{{ item.spentOn }}</td>
              <td>{{ item.category }}</td>
              <td>{{ item.description }}</td>
              <td class="amount">{{ item.amount | number: '1.2-2' }}</td>
            </tr>
          }
        </tbody>
      </table>
      @if (c.allowedActions.length) {
        <div class="actions">
          <input [formControl]="comment" placeholder="Comment" aria-label="Comment" maxlength="500" />
          @for (action of c.allowedActions; track action) {
            <button [disabled]="busy()" (click)="act(action)">{{ action }}</button>
          }
        </div>
      }
    }
  `,
})
export class ClaimPage implements OnInit {
  private readonly http = inject(HttpClient);
  readonly id = input.required<string>(); // from the route
  readonly claim = signal<ClaimDetail | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly comment = new FormControl('', { nonNullable: true });

  ngOnInit() {
    this.http.get<ClaimDetail>(`/api/claims/${this.id()}`).subscribe({
      next: (claim) => this.claim.set(claim),
      error: (error) => this.error.set(messageOf(error)),
    });
  }

  /** The API decides which actions are allowed; this page only shows them. */
  act(action: ClaimAction) {
    this.busy.set(true);
    this.error.set('');
    const body = { version: this.claim()!.version, comment: this.comment.value || null };
    this.http.post<ClaimDetail>(`/api/claims/${this.id()}/${action.toLowerCase()}`, body).subscribe({
      next: (claim) => {
        this.claim.set(claim);
        this.comment.reset();
        this.busy.set(false);
      },
      error: (error) => {
        this.error.set(messageOf(error));
        this.busy.set(false);
      },
    });
  }
}
