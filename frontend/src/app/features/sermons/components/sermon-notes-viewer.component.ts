import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { parseSermonNotes } from '../utils/sermon-format.util';

@Component({
  selector: 'app-sermon-notes-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notes-stack stack-lg">
      @if (keyQuote()) {
        <blockquote class="card quote-card">
          <span class="eyebrow">Frase destacada</span>
          <p class="quote-text font-script">&laquo;{{ keyQuote() }}&raquo;</p>
        </blockquote>
      }

      @if (blocks().length > 0 || studyGuideUrl()) {
        <section class="card notes-card stack" aria-labelledby="sermon-notes-heading">
          <div class="notes-header">
            <div>
              <span class="eyebrow">Bosquejo y estudio</span>
              <h2 id="sermon-notes-heading" class="notes-heading">Notas del sermón</h2>
            </div>

            @if (studyGuideUrl(); as guideUrl) {
              <a
                class="btn btn-secondary btn-sm"
                [href]="guideUrl"
                target="_blank"
                rel="noopener noreferrer">
                Descargar guía de estudio
              </a>
            }
          </div>

          @if (blocks().length > 0) {
            <div class="notes-body">
              @for (block of blocks(); track $index) {
                @switch (block.kind) {
                  @case ('heading') {
                    <h3 class="note-h1">{{ block.text }}</h3>
                  }
                  @case ('subheading') {
                    <h4 class="note-h2">{{ block.text }}</h4>
                  }
                  @case ('bullet') {
                    <p class="note-bullet">
                      <span class="bullet-dot" aria-hidden="true"></span>
                      <span>{{ block.text }}</span>
                    </p>
                  }
                  @case ('quote') {
                    <p class="note-quote">{{ block.text }}</p>
                  }
                  @default {
                    <p class="note-p">{{ block.text }}</p>
                  }
                }
              }
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    .quote-card {
      background-color: var(--surface-sidebar);
      color: var(--text-on-dark);
      border-radius: var(--radius-xl);
      padding: clamp(1.75rem, 3.5vw, 2.75rem);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .quote-card .eyebrow {
      color: var(--brand-sky);
    }

    .quote-text {
      font-size: clamp(1.7rem, 3vw, 2.4rem);
      line-height: 1.3;
      color: var(--brand-gold);
      margin: 0;
    }

    .notes-card {
      padding: clamp(1.5rem, 3vw, 2.5rem);
    }

    .notes-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      flex-wrap: wrap;
      padding-bottom: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
    }

    .notes-heading {
      font-size: 1.35rem;
      color: var(--text-primary);
      margin-top: var(--space-1);
    }

    .notes-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .note-h1 {
      font-size: 1.15rem;
      color: var(--text-primary);
      margin-top: var(--space-3);
    }

    .note-h2 {
      font-size: 1rem;
      color: var(--accent-primary);
      margin-top: var(--space-2);
    }

    .note-p {
      color: var(--text-secondary);
      line-height: 1.75;
      font-size: 0.96rem;
    }

    .note-bullet {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      color: var(--text-secondary);
      line-height: 1.7;
      font-size: 0.95rem;
    }

    .bullet-dot {
      width: 7px;
      height: 7px;
      border-radius: var(--radius-pill);
      background-color: var(--accent-primary);
      margin-top: 0.6rem;
      flex-shrink: 0;
    }

    .note-quote {
      background-color: var(--surface-canvas);
      border-radius: var(--radius-md);
      padding: var(--space-4);
      color: var(--text-primary);
      font-style: italic;
      line-height: 1.7;
    }
  `]
})
export class SermonNotesViewerComponent {
  readonly keyQuote = input<string>('');
  readonly notesMarkdown = input<string>('');
  readonly studyGuideUrl = input<string | null>(null);

  protected readonly blocks = computed(() => parseSermonNotes(this.notesMarkdown()));
}
