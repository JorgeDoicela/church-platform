import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-error-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message()) {
      <div class="alert-error" role="alert">
        <strong>Error:</strong> {{ message() }}
      </div>
    }
  `
})
export class ErrorBannerComponent {
  readonly message = input<string | null>(null);
}
