import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-sermon-filter-bar',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="card filter-panel stack-sm" (ngSubmit)="submitted.emit()">
      <div class="filter-grid">
        <div class="field">
          <label for="sermon-search">Buscar sermón</label>
          <input
            id="sermon-search"
            class="input"
            type="search"
            name="search"
            placeholder="Título, pasaje, tema o predicador..."
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTermChange.emit($event)" />
        </div>

        <div class="field">
          <label for="sermon-speaker">Predicador</label>
          <select
            id="sermon-speaker"
            class="input"
            name="speaker"
            [ngModel]="selectedSpeaker()"
            (ngModelChange)="speakerChange.emit($event)">
            <option value="">Todos los predicadores</option>
            @for (sp of speakers(); track sp) {
              <option [value]="sp">{{ sp }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="sermon-book">Libro bíblico</label>
          <select
            id="sermon-book"
            class="input"
            name="bibleBook"
            [ngModel]="selectedBibleBook()"
            (ngModelChange)="bibleBookChange.emit($event)">
            <option value="">Todos los libros</option>
            @for (book of bibleBooks(); track book) {
              <option [value]="book">{{ book }}</option>
            }
          </select>
        </div>

        <div class="filter-actions">
          <button type="submit" class="btn btn-primary btn-sm">Buscar</button>
          @if (hasActiveFilters()) {
            <button type="button" class="btn btn-secondary btn-sm" (click)="cleared.emit()">
              Limpiar
            </button>
          }
        </div>
      </div>

      @if (selectedTag(); as tag) {
        <div class="active-tag-row">
          <span class="text-muted">Etiqueta activa:</span>
          <span class="badge">#{{ tag }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="tagCleared.emit()">
            Quitar etiqueta
          </button>
        </div>
      }
    </form>
  `,
  styles: [`
    .filter-panel {
      padding: var(--space-5);
    }

    .filter-grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr 1fr auto;
      gap: var(--space-4);
      align-items: end;
    }

    .filter-actions {
      display: flex;
      gap: var(--space-2);
      align-items: center;
    }

    .active-tag-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
      font-size: 0.85rem;
      padding-top: var(--space-2);
      border-top: 1px solid var(--border-subtle);
    }

    @media (max-width: 960px) {
      .filter-grid {
        grid-template-columns: 1fr 1fr;
      }
    }

    @media (max-width: 600px) {
      .filter-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class SermonFilterBarComponent {
  readonly searchTerm = input('');
  readonly selectedSpeaker = input('');
  readonly selectedBibleBook = input('');
  readonly selectedTag = input<string | null>(null);
  readonly speakers = input.required<readonly string[]>();
  readonly bibleBooks = input.required<readonly string[]>();
  readonly hasActiveFilters = input(false);

  readonly searchTermChange = output<string>();
  readonly speakerChange = output<string>();
  readonly bibleBookChange = output<string>();
  readonly submitted = output<void>();
  readonly cleared = output<void>();
  readonly tagCleared = output<void>();
}
