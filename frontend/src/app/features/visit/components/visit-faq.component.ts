import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { VisitFaqItem } from '../models/visit.models';

@Component({
  selector: 'app-visit-faq',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="faq-layout">
      <div class="faq-intro">
        <span class="public-eyebrow">PREGUNTAS FRECUENTES</span>
        <h2 id="visit-faq-heading" class="faq-heading">Dudas antes de tu visita</h2>
        <p class="faq-subtitle">
          Respuestas claras para que puedas planificar tu llegada con total tranquilidad.
        </p>
      </div>

      <div class="faq-accordion">
        @for (faq of faqs(); track faq.id) {
          <article class="faq-row" [class.is-open]="openFaqId() === faq.id">
            <button
              type="button"
              class="faq-trigger"
              [attr.aria-expanded]="openFaqId() === faq.id"
              (click)="toggle(faq.id)">
              <span class="faq-question font-heading">{{ faq.question }}</span>
              <svg class="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            @if (openFaqId() === faq.id) {
              <p class="faq-answer">{{ faq.answer }}</p>
            }
          </article>
        }
      </div>
    </div>
  `,
  styles: [`
    .faq-layout {
      display: grid;
      grid-template-columns: 0.85fr 1.35fr;
      gap: clamp(2rem, 5vw, 4.5rem);
      align-items: start;
    }

    .faq-intro {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .faq-heading {
      font-size: clamp(1.7rem, 2.8vw, 2.3rem);
      color: var(--text-primary);
      line-height: 1.15;
    }

    .faq-subtitle {
      font-size: 0.96rem;
      color: var(--text-secondary);
      line-height: 1.7;
      max-width: 34ch;
    }

    .faq-accordion {
      display: flex;
      flex-direction: column;
      border-top: 1px solid var(--border-subtle);
    }

    .faq-row {
      border-bottom: 1px solid var(--border-subtle);
    }

    .faq-trigger {
      width: 100%;
      background: transparent;
      border: 0;
      padding: 1.35rem 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      text-align: left;
      cursor: pointer;
      color: var(--text-primary);
    }

    .faq-question {
      font-size: 1rem;
      font-weight: 600;
      line-height: 1.4;
    }

    .faq-chevron {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      color: var(--text-secondary);
      transition: transform var(--transition-fast), color var(--transition-fast);
    }

    .faq-row.is-open .faq-chevron {
      transform: rotate(180deg);
      color: var(--accent-primary);
    }

    .faq-answer {
      padding: 0 0 1.45rem;
      font-size: 0.94rem;
      color: var(--text-secondary);
      line-height: 1.75;
      max-width: 62ch;
    }

    @media (max-width: 900px) {
      .faq-layout {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class VisitFaqComponent {
  readonly faqs = input.required<readonly VisitFaqItem[]>();
  protected readonly openFaqId = signal<string | null>('faq-register');

  protected toggle(id: string): void {
    this.openFaqId.update((current) => (current === id ? null : id));
  }
}
