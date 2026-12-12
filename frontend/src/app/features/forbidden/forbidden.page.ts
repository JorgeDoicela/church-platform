import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack forbidden-card">
      <h1>403 - Acceso denegado</h1>
      <p class="text-muted">Tu cuenta no tiene los permisos necesarios para acceder a este módulo ministerial.</p>
      <div>
        <a class="btn btn-secondary" routerLink="/">Volver al inicio</a>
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
