import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  BroadcastAnalyticsSummary,
  LiveBroadcast,
  MinistryAnalyticsOverview
} from '../models/broadcasting.models';

@Component({
  selector: 'app-broadcast-analytics-dashboard',
  standalone: true,
  imports: [DatePipe, LoaderComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack-lg">
      <div class="analytics-controls card">
        <div class="control-group">
          <label for="analytics-broadcast-select" class="control-label">Transmisión seleccionada</label>
          <select
            id="analytics-broadcast-select"
            class="input"
            [value]="selectedBroadcastId() ?? ''"
            (change)="onBroadcastChange($event)">
            <option value="">Selecciona una transmisión...</option>
            @for (b of broadcasts(); track b.id) {
              <option [value]="b.id">{{ b.title }} ({{ b.status }})</option>
            }
          </select>
        </div>

        <div class="control-actions">
          <div class="range-pills" role="group" aria-label="Rango de resumen">
            @for (d of dayRanges; track d) {
              <button
                type="button"
                class="btn btn-sm"
                [class.btn-primary]="(overview()?.days ?? 30) === d"
                [class.btn-secondary]="(overview()?.days ?? 30) !== d"
                (click)="daysChanged.emit(d)">
                {{ d }}d
              </button>
            }
          </div>

          @if (selectedBroadcastId(); as id) {
            @if (canRecordManual()) {
              <button type="button" class="btn btn-gold btn-sm" (click)="openManualModal.emit(id)">
                Registrar TikTok / IG
              </button>
            }
            <button type="button" class="btn btn-secondary btn-sm" (click)="exportCsv.emit(id)">
              Exportar CSV
            </button>
          }
        </div>
      </div>

      @if (overview(); as ov) {
        <section class="grid-4" aria-label="Indicadores generales del período">
          <article class="card kpi-card">
            <span class="eyebrow">VISTAS COMBINADAS ({{ ov.days }}D)</span>
            <strong class="kpi-value">{{ ov.combinedTotalViews }}</strong>
            <span class="kpi-sub">{{ ov.totalBroadcasts }} transmisiones en el período</span>
          </article>
          <article class="card kpi-card">
            <span class="eyebrow">ESPECTADORES ÚNICOS WEB</span>
            <strong class="kpi-value">{{ ov.totalWebUniqueViewers }}</strong>
            <span class="kpi-sub">Sesiones anónimas en /en-vivo</span>
          </article>
          <article class="card kpi-card">
            <span class="eyebrow">PICO CONCURRENTE MÁXIMO</span>
            <strong class="kpi-value">{{ ov.highestPeakConcurrent }}</strong>
            <span class="kpi-sub">Suma multiplataforma simultánea</span>
          </article>
          <article class="card kpi-card">
            <span class="eyebrow">CLICS SALIENTES</span>
            <strong class="kpi-value">{{ ov.totalExternalClicks }}</strong>
            <span class="kpi-sub">Aperturas en TikTok, FB o YouTube</span>
          </article>
        </section>
      }

      @if (loading()) {
        <app-loader mode="block" size="md" label="Calculando métricas de transmisión..." />
      } @else if (summary(); as s) {
        <section class="grid-4" aria-label="Indicadores de la transmisión seleccionada">
          <article class="card kpi-card">
            <span class="eyebrow">PICO CONCURRENTE TOTAL</span>
            <strong class="kpi-value">{{ s.peakTotalConcurrentViewers }}</strong>
            <span class="kpi-sub">En web ahora: {{ s.webActiveConcurrentNow }}</span>
          </article>
          <article class="card kpi-card">
            <span class="eyebrow">VISTAS TOTALES</span>
            <strong class="kpi-value">{{ s.combinedTotalViews }}</strong>
            <span class="kpi-sub">Únicos web: {{ s.webUniqueViewers }}</span>
          </article>
          <article class="card kpi-card">
            <span class="eyebrow">PERMANENCIA WEB PROMEDIO</span>
            <strong class="kpi-value">{{ s.averageWebWatchMinutes }} min</strong>
            <span class="kpi-sub">Calculado por heartbeats activos</span>
          </article>
          <article class="card kpi-card">
            <span class="eyebrow">INTERACCIONES</span>
            <strong class="kpi-value">{{ s.totalLikes + s.totalShares + s.totalCalendarAdds }}</strong>
            <span class="kpi-sub">{{ s.totalLikes }} likes · {{ s.totalShares }} compartidos · {{ s.totalCalendarAdds }} .ics</span>
          </article>
        </section>

        <div class="grid-2">
          <article class="card stack-sm">
            <div class="card-head">
              <h3 class="panel-title">Curva de audiencia concurrente</h3>
              <span class="text-muted meta-small">{{ s.timeline.length }} capturas</span>
            </div>

            @if (chartData(); as chart) {
              <svg
                class="timeline-svg"
                [attr.viewBox]="'0 0 ' + chart.width + ' ' + chart.height"
                role="img"
                aria-label="Gráfico de espectadores concurrentes a lo largo de la transmisión">
                <defs>
                  <linearGradient id="liveAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="var(--brand-sky)" stop-opacity="0.38" />
                    <stop offset="100%" stop-color="var(--brand-sky)" stop-opacity="0.02" />
                  </linearGradient>
                </defs>
                <line x1="16" y1="20" [attr.x2]="chart.width - 16" y2="20" class="grid-line" />
                <line x1="16" [attr.y1]="chart.height / 2" [attr.x2]="chart.width - 16" [attr.y2]="chart.height / 2" class="grid-line" />
                <line x1="16" [attr.y1]="chart.height - 22" [attr.x2]="chart.width - 16" [attr.y2]="chart.height - 22" class="grid-line" />
                <polygon [attr.points]="chart.areaPoints" fill="url(#liveAreaGrad)" />
                <polyline [attr.points]="chart.linePoints" fill="none" stroke="var(--accent-primary)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
                @for (pt of chart.dots; track $index) {
                  <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="3.5" fill="var(--brand-gold)" />
                }
              </svg>
              <div class="chart-footer">
                <span>Inicio: {{ s.timeline[0].capturedAtUtc | date: 'HH:mm' }}</span>
                <span>Máximo: {{ chart.maxVal }} concurrentes</span>
                <span>Última: {{ s.timeline[s.timeline.length - 1].capturedAtUtc | date: 'HH:mm' }}</span>
              </div>
            } @else {
              <p class="text-muted empty-note">
                Aún no hay capturas temporales. Se generan automáticamente con YouTube Data API v3 durante el Live o al registrar métricas manuales.
              </p>
            }
          </article>

          <article class="card stack-sm">
            <h3 class="panel-title">Comparativa por plataforma</h3>
            @for (row of s.platformBreakdown; track row.platform) {
              <div class="bar-item">
                <div class="bar-head">
                  <strong>{{ row.platform }}</strong>
                  <span class="text-muted meta-small">
                    {{ row.totalViews }} vistas · pico {{ row.peakConcurrentViewers }} · {{ row.externalClicks }} clics
                  </span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" [style.width.%]="platformPercent(row.totalViews)"></div>
                </div>
              </div>
            } @empty {
              <p class="text-muted empty-note">Sin datos por plataforma todavía.</p>
            }
          </article>
        </div>

        <div class="grid-2">
          <article class="card stack-sm">
            <h3 class="panel-title">Fuentes de tráfico (UTM y Referrer)</h3>
            @for (src of s.trafficSources; track src.source) {
              <div class="list-row split-row">
                <span>{{ src.source }}</span>
                <span class="mono">{{ src.uniqueSessions }} sesiones</span>
              </div>
            } @empty {
              <p class="text-muted empty-note">Sin visitas web registradas para esta transmisión.</p>
            }
          </article>

          <article class="card stack-sm">
            <h3 class="panel-title">Dispositivos en /en-vivo</h3>
            @for (dev of s.deviceBreakdown; track dev.deviceType) {
              <div class="list-row split-row">
                <span>{{ dev.deviceType }}</span>
                <span class="mono">{{ dev.uniqueSessions }} sesiones</span>
              </div>
            } @empty {
              <p class="text-muted empty-note">Sin datos de dispositivos registrados.</p>
            }
          </article>
        </div>
      } @else {
        <app-empty-state
          title="Selecciona una transmisión para ver sus analíticas"
          description="Podrás revisar la curva de audiencia, el alcance combinado por plataforma, fuentes de tráfico y exportar el reporte en CSV." />
      }
    </div>
  `,
  styles: [`
    .analytics-controls {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .control-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      flex: 1;
      min-width: 240px;
    }

    .control-label {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .control-actions,
    .range-pills {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: center;
    }

    .kpi-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .kpi-value {
      font-family: var(--font-heading);
      font-size: 1.75rem;
      color: var(--text-primary);
      font-variant-numeric: tabular-nums;
    }

    .kpi-sub,
    .meta-small,
    .empty-note {
      font-size: 0.8rem;
      color: var(--text-secondary);
      margin: 0;
    }

    .card-head,
    .bar-head,
    .split-row,
    .chart-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .panel-title {
      margin: 0;
      font-size: 1rem;
      color: var(--text-primary);
    }

    .timeline-svg {
      width: 100%;
      height: 190px;
      display: block;
    }

    .grid-line {
      stroke: var(--border-subtle);
      stroke-dasharray: 4 4;
      stroke-width: 1;
    }

    .chart-footer {
      font-size: 0.78rem;
      color: var(--text-secondary);
    }

    .bar-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }
  `]
})
export class BroadcastAnalyticsDashboardComponent {
  readonly broadcasts = input.required<readonly LiveBroadcast[]>();
  readonly selectedBroadcastId = input<string | null>(null);
  readonly overview = input<MinistryAnalyticsOverview | null>(null);
  readonly summary = input<BroadcastAnalyticsSummary | null>(null);
  readonly loading = input<boolean>(false);
  readonly canRecordManual = input<boolean>(false);

  readonly broadcastSelected = output<string>();
  readonly daysChanged = output<number>();
  readonly openManualModal = output<string>();
  readonly exportCsv = output<string>();

  protected readonly dayRanges: readonly number[] = [30, 90, 180];

  protected readonly chartData = computed(() => {
    const timeline = this.summary()?.timeline ?? [];
    if (timeline.length === 0) return null;

    const width = 520;
    const height = 180;
    const padX = 18;
    const padTop = 20;
    const padBottom = 22;
    const usableW = width - padX * 2;
    const usableH = height - padTop - padBottom;
    const maxVal = Math.max(1, ...timeline.map((p) => p.concurrentViewers));

    const dots = timeline.map((pt, index) => {
      const x = timeline.length === 1
        ? width / 2
        : padX + (index / (timeline.length - 1)) * usableW;
      const y = padTop + usableH - (pt.concurrentViewers / maxVal) * usableH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const linePoints = dots.map((d) => `${d.x},${d.y}`).join(' ');
    const baselineY = height - padBottom;
    const areaPoints = `${dots[0].x},${baselineY} ${linePoints} ${dots[dots.length - 1].x},${baselineY}`;

    return { width, height, maxVal, dots, linePoints, areaPoints };
  });

  protected platformPercent(views: number): number {
    const breakdown = this.summary()?.platformBreakdown ?? [];
    const maxViews = Math.max(1, ...breakdown.map((p) => p.totalViews));
    return Math.round((views / maxViews) * 100);
  }

  protected onBroadcastChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value) {
      this.broadcastSelected.emit(value);
    }
  }
}
