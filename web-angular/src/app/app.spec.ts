import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Auth, authInterceptor } from './auth';

const claim = {
  id: 7, title: 'Trip to Rabat', owner: { fullName: 'Amina' }, status: 'SUBMITTED', total: 120,
  currency: 'MAD', version: 3, allowedActions: ['APPROVE', 'REJECT'],
  items: [{ id: 1, spentOn: '2026-10-01', category: 'MEALS', amount: 120, description: 'Lunch' }],
};

describe('ExpenseFlow', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function openClaim() {
    TestBed.inject(Auth).token = 'abc';
    const harness = await RouterTestingHarness.create('/claims/7');
    http.expectOne('/api/claims/7').flush(claim);
    harness.detectChanges();
    return harness;
  }

  function button(harness: RouterTestingHarness, label: string) {
    return [...harness.routeNativeElement!.querySelectorAll('button')].find((b) => b.textContent === label);
  }

  it('sends a visitor who is not signed in to the login page', async () => {
    await RouterTestingHarness.create('/claims');
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('shows only the actions that the API allows, and sends the version read', async () => {
    const harness = await openClaim();
    expect(button(harness, 'PAY')).toBeUndefined();
    button(harness, 'APPROVE')!.click();
    const request = http.expectOne('/api/claims/7/approve');
    expect(request.request.body).toEqual({ version: 3, comment: null });
    expect(request.request.headers.get('Authorization')).toBe('Bearer abc');
    request.flush({ ...claim, status: 'APPROVED', allowedActions: [] });
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('APPROVED');
  });

  it('shows the message of the API when someone else changed the claim', async () => {
    const harness = await openClaim();
    button(harness, 'REJECT')!.click();
    http.expectOne('/api/claims/7/reject').flush({ detail: 'The claim has changed' }, { status: 409, statusText: 'Conflict' });
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('.error')!.textContent).toBe('The claim has changed');
  });

  it('returns to the login page when the token has expired', async () => {
    await openClaim();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/claims');
    http.expectOne((r) => r.url === '/api/claims').flush({}, { status: 401, statusText: 'Unauthorized' });
    await vi.waitFor(() => expect(router.url).toBe('/login'));
    expect(TestBed.inject(Auth).token).toBeNull();
  });
});
