import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack forbidden-card">
      <h1>403 - Access Denied</h1>
      <p class="text-muted">Your account does not have the required permissions for this ministry module.</p>
      <div>
        <a class="btn btn-secondary" routerLink="/">Return to workspace</a>
      </div>
    </section>
  `,
  styles: [`
    .forbidden-card {
      max-width: 520px;
      margin: var(--space-8) auto;
    }
  `]
})
export class ForbiddenPageComponent {}
