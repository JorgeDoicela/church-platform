import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { TopNavbarIconComponent } from './top-navbar.icons';
import { NavbarSearchConfig } from './top-navbar.models';

@Component({
  selector: 'app-top-navbar-search',
  standalone: true,
  imports: [TopNavbarIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-full-width]': 'fullWidth()'
  },
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
    }

    .search-shell {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      height: 38px;
      padding: 0 0.75rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--nb-bd);
      background: var(--nb-search-bg);
      color: var(--nb-fg);
      transition: border-color var(--transition-fast), background-color var(--transition-fast), width var(--transition-fast);
      width: 220px;
    }

    :host(.is-full-width),
    :host(.is-full-width) .search-shell {
      width: 100%;
    }

    .search-shell:focus-within {
      border-color: var(--nb-acc);
    }

    .search-icon {
      font-size: 0.95rem;
      color: var(--nb-mut);
    }

    .search-input {
      border: 0;
      background: transparent;
      color: inherit;
      font: 400 0.82rem/1 var(--font-sans);
      width: 100%;
      min-width: 0;
      outline: none;
    }

    .search-input::placeholder {
      color: var(--nb-mut);
    }

    .search-clear {
      border: 0;
      background: transparent;
      color: var(--nb-mut);
      cursor: pointer;
      display: grid;
      place-items: center;
      padding: 2px;
      border-radius: var(--radius-pill);
      transition: color var(--transition-fast), background-color var(--transition-fast);
    }

    .search-clear:hover {
      color: var(--nb-fg);
      background: var(--nb-hov);
    }

    .search-clear svg {
      width: 14px;
      height: 14px;
    }

    .search-trigger {
      color: var(--nb-mut);
      border-color: var(--nb-bd);
    }

    .search-trigger:hover {
      background: var(--nb-hov);
      color: var(--nb-fg);
    }
  `],
  template: `
    @if (config().expandable && !expanded()) {
      <button
        type="button"
        class="icon-btn search-trigger"
        [attr.aria-label]="config().ariaLabel ?? 'Abrir búsqueda'"
        [attr.title]="config().placeholder ?? 'Buscar'"
        (click)="openExpanded()">
        <app-top-navbar-icon name="search" />
      </button>
    } @else {
      <form class="search-shell" role="search" (submit)="onSubmit($event)">
        <app-top-navbar-icon class="search-icon" name="search" />
        <input
          #searchInput
          type="search"
          class="search-input"
          [value]="query()"
          [placeholder]="config().placeholder ?? 'Buscar...'"
          [attr.aria-label]="config().ariaLabel ?? config().placeholder ?? 'Buscar'"
          (input)="onInput($event)"
          (keydown.escape)="onEscape()" />
        @if (query().length > 0 || config().expandable) {
          <button
            type="button"
            class="search-clear"
            [attr.aria-label]="query().length > 0 ? 'Limpiar búsqueda' : 'Cerrar búsqueda'"
            (click)="onClearOrCollapse()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        }
      </form>
    }
  `
})
export class TopNavbarSearchComponent {
  readonly config = input.required<NavbarSearchConfig>();
  readonly fullWidth = input(false);

  readonly queryChange = output<string>();
  readonly querySubmit = output<string>();

  protected readonly query = signal('');
  protected readonly expanded = signal(false);

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  constructor() {
    effect(() => {
      const initial = this.config().initialValue;
      if (initial !== undefined) {
        this.query.set(initial);
      }
    });
  }

  protected openExpanded(): void {
    this.expanded.set(true);
    queueMicrotask(() => {
      this.searchInput()?.nativeElement.focus();
    });
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    this.queryChange.emit(value);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.querySubmit.emit(this.query().trim());
  }

  protected onClearOrCollapse(): void {
    if (this.query().length > 0) {
      this.query.set('');
      this.queryChange.emit('');
      this.searchInput()?.nativeElement.focus();
      return;
    }
    if (this.config().expandable) {
      this.expanded.set(false);
    }
  }

  protected onEscape(): void {
    if (this.query().length > 0) {
      this.query.set('');
      this.queryChange.emit('');
    } else if (this.config().expandable) {
      this.expanded.set(false);
    }
  }
}
