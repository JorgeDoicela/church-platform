import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MapLandmark } from './visit-map-3d.landmarks';

export type Map3dOverlayLayout = 'landing' | 'hub';

@Component({
  selector: 'app-visit-map-3d-landmarks-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      pointer-events: none;
      position: absolute;
      inset: 0;
      z-index: 4;
    }

    .landmarks-dock {
      position: absolute;
      left: var(--space-4);
      bottom: var(--space-4);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-2);
      max-width: min(360px, calc(100% - 88px));
      pointer-events: none;
    }

    .landmarks-dock.is-hub {
      top: var(--space-5);
      right: var(--space-5);
      left: auto;
      bottom: auto;
      align-items: flex-end;
      max-width: min(340px, calc(100% - 40px));
    }

    .landmarks-toolbar {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      pointer-events: auto;
    }

    .landmarks-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 0.48rem 0.95rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: var(--glass-surface-bg);
      backdrop-filter: blur(var(--glass-surface-blur));
      -webkit-backdrop-filter: blur(var(--glass-surface-blur));
      color: var(--text-primary);
      box-shadow: var(--shadow-sm);
      font: 700 0.75rem/1 var(--font-heading);
      cursor: pointer;
      transition: background-color var(--transition-fast), border-color var(--transition-fast), color var(--transition-fast);
    }

    .landmarks-toggle-btn:hover,
    .landmarks-toggle-btn.is-active,
    .landmark-row-btn.is-selected {
      background: var(--accent-primary);
      border-color: var(--accent-primary);
      color: var(--accent-on-primary);
    }

    .landmarks-toggle-btn svg {
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }

    .landmarks-list-card,
    .landmark-detail-card {
      width: 100%;
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      pointer-events: auto;
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .panel-title-group,
    .landmark-row-copy {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .panel-eyebrow {
      font: 700 0.66rem/1.2 var(--font-heading);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }

    .panel-heading {
      font: 700 0.88rem/1.25 var(--font-heading);
      color: var(--text-primary);
      margin: 0;
    }

    .icon-close-btn {
      width: 28px;
      height: 28px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background: transparent;
      color: var(--text-secondary);
      display: grid;
      place-items: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast);
    }

    .icon-close-btn:hover {
      background: var(--surface-elevated);
      border-color: var(--accent-primary);
      color: var(--accent-primary);
    }

    .icon-close-btn svg {
      width: 14px;
      height: 14px;
    }

    .landmarks-grid {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 240px;
      overflow-y: auto;
      padding-right: 2px;
    }

    .landmark-row-btn {
      width: 100%;
      text-align: left;
      padding: 0.55rem 0.75rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      background: var(--surface-card);
      color: var(--text-primary);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      cursor: pointer;
      transition: border-color var(--transition-fast), background-color var(--transition-fast), color var(--transition-fast);
    }

    .landmark-row-btn:hover {
      border-color: var(--accent-primary);
      background: var(--surface-elevated);
    }

    .landmark-row-name,
    .landmark-row-meta {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .landmark-row-name {
      font: 700 0.78rem/1.25 var(--font-heading);
    }

    .landmark-row-meta {
      font-size: 0.71rem;
      color: var(--text-secondary);
    }

    .landmark-row-dist {
      font: 700 0.7rem/1 var(--font-heading);
      color: var(--text-secondary);
      white-space: nowrap;
      flex-shrink: 0;
    }

    .landmark-row-btn.is-selected .landmark-row-meta,
    .landmark-row-btn.is-selected .landmark-row-dist {
      color: var(--accent-on-primary);
      opacity: 0.9;
    }

    .detail-street,
    .detail-tip {
      margin: 0;
    }

    .detail-street {
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .detail-tip {
      font-size: 0.8rem;
      line-height: 1.5;
      color: var(--text-secondary);
    }

    .detail-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    @media (max-width: 640px) {
      .landmarks-dock {
        left: var(--space-3);
        right: auto;
        bottom: 62px;
        max-width: calc(100% - 76px);
      }

      .landmarks-dock.is-hub {
        top: 66px;
        right: var(--space-3);
        left: var(--space-3);
        max-width: none;
        align-items: flex-end;
      }

      .landmarks-grid {
        max-height: 175px;
      }
    }
  `],
  template: `
    <div class="landmarks-dock" [class.is-hub]="overlayLayout() === 'hub'">
      @if (selectedLandmark(); as active) {
        <section class="landmark-detail-card surface-glass-card" aria-label="Detalle de referencia cercana">
          <div class="panel-header">
            <div class="panel-title-group">
              <span class="panel-eyebrow">{{ active.categoryLabel }} · {{ active.distanceLabel }}</span>
              <h4 class="panel-heading">{{ active.name }}</h4>
            </div>
            <button
              type="button"
              class="icon-close-btn"
              title="Cerrar referencia"
              aria-label="Cerrar detalle de referencia"
              (click)="clearSelection.emit()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <p class="detail-street">{{ active.streetHint }}</p>
          <p class="detail-tip">{{ active.arrivalTip }}</p>

          <div class="detail-actions">
            <button type="button" class="btn btn-primary btn-sm" (click)="recenterTemple.emit()">
              Volver al templo
            </button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="toggleDrawer.emit()">
              {{ drawerOpen() ? 'Ocultar lista' : 'Ver más referencias' }}
            </button>
          </div>
        </section>
      }

      @if (drawerOpen()) {
        <section class="landmarks-list-card surface-glass-card" aria-label="Referencias para llegar al templo">
          <div class="panel-header">
            <div class="panel-title-group">
              <span class="panel-eyebrow">Guamaní - Cornejo</span>
              <h4 class="panel-heading">Referencias para llegar</h4>
            </div>
            <button
              type="button"
              class="icon-close-btn"
              title="Cerrar lista"
              aria-label="Cerrar lista de referencias"
              (click)="toggleDrawer.emit()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div class="landmarks-grid" role="list">
            @for (landmark of landmarks(); track landmark.id) {
              <button
                type="button"
                role="listitem"
                class="landmark-row-btn"
                [class.is-selected]="selectedLandmark()?.id === landmark.id"
                [attr.aria-pressed]="selectedLandmark()?.id === landmark.id"
                (click)="landmarkSelected.emit(landmark)">
                <span class="landmark-row-copy">
                  <span class="landmark-row-name">{{ landmark.name }}</span>
                  <span class="landmark-row-meta">{{ landmark.streetHint }}</span>
                </span>
                <span class="landmark-row-dist">{{ landmark.distanceLabel.split(' · ')[0] }}</span>
              </button>
            }
          </div>
        </section>
      }

      <div class="landmarks-toolbar">
        <button
          type="button"
          class="landmarks-toggle-btn"
          [class.is-active]="drawerOpen()"
          [attr.aria-expanded]="drawerOpen()"
          (click)="toggleDrawer.emit()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>Referencias ({{ landmarks().length }})</span>
        </button>
      </div>
    </div>
  `
})
export class VisitMap3dLandmarksPanelComponent {
  readonly landmarks = input.required<readonly MapLandmark[]>();
  readonly selectedLandmark = input<MapLandmark | null>(null);
  readonly drawerOpen = input(false);
  readonly overlayLayout = input<Map3dOverlayLayout>('landing');

  readonly landmarkSelected = output<MapLandmark>();
  readonly clearSelection = output<void>();
  readonly toggleDrawer = output<void>();
  readonly recenterTemple = output<void>();
}
