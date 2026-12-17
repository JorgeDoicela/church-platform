import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionService } from '../../../core/rbac/permission.service';
import { PERMISSIONS } from '../../../core/rbac/permissions.constants';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { BroadcastAnalyticsDashboardComponent } from '../components/broadcast-analytics-dashboard.component';
import { BroadcastEditorDrawerComponent } from '../components/broadcast-editor-drawer.component';
import { LiveControlBarComponent } from '../components/live-control-bar.component';
import { ManualMetricsModalComponent } from '../components/manual-metrics-modal.component';
import { PrayerRequestsInboxComponent } from '../components/prayer-requests-inbox.component';
import {
  CreateBroadcastRequest,
  LiveBroadcast,
  LivePlatform,
  PrayerRequestStatus,
  RecordManualMetricsRequest,
  UpdateBroadcastRequest,
  UpsertPlatformLinkRequest
} from '../models/broadcasting.models';
import { BroadcastingStateService, StatusFilter } from '../services/broadcasting-state.service';

type WorkspaceView = 'broadcasts' | 'analytics' | 'prayers';

@Component({
  selector: 'app-broadcasting-workspace-page',
  standalone: true,
  imports: [
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    LoaderComponent,
    StatusBadgeComponent,
    LiveControlBarComponent,
    BroadcastEditorDrawerComponent,
    BroadcastAnalyticsDashboardComponent,
    ManualMetricsModalComponent,
    PrayerRequestsInboxComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Transmisiones en Vivo"
      subtitle="Administra cultos multiplataforma (YouTube, Facebook, TikTok), estado en vivo y archivo de prédicas.">
      @if (state.liveCount() > 0) {
        <app-status-badge [label]="state.liveCount() + ' en vivo ahora'" tone="gold" />
      }
      <button type="button" class="btn btn-secondary" (click)="state.refresh()">Actualizar</button>
      @if (canManage()) {
        <button type="button" class="btn btn-primary" (click)="openCreate()">Nueva transmisión</button>
      }
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    @if (state.notice()) {
      <div class="notice-banner" role="status">{{ state.notice() }}</div>
    }

    <nav class="tabs" role="tablist" aria-label="Secciones de transmisiones">
      <button
        type="button"
        role="tab"
        class="tab"
        [class.active]="activeView() === 'broadcasts'"
        (click)="activeView.set('broadcasts')">
        Transmisiones ({{ state.broadcasts().length }})
      </button>
      @if (canReadAnalytics()) {
        <button
          type="button"
          role="tab"
          class="tab"
          [class.active]="activeView() === 'analytics'"
          (click)="openAnalyticsTab()">
          Analíticas
        </button>
      }
      @if (canReadPrayers()) {
        <button
          type="button"
          role="tab"
          class="tab"
          [class.active]="activeView() === 'prayers'"
          (click)="openPrayersTab()">
          Peticiones de Oración
        </button>
      }
    </nav>

    @if (activeView() === 'broadcasts') {
      <div class="filter-bar" role="group" aria-label="Filtrar transmisiones por estado">
        @for (tab of filterTabs; track tab.value) {
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-primary]="state.statusFilter() === tab.value"
            [class.btn-secondary]="state.statusFilter() !== tab.value"
            (click)="state.setFilter(tab.value)">
            {{ tab.label }}
          </button>
        }
      </div>

      <section class="stack" aria-live="polite">
        @if (state.loading()) {
          <app-loader mode="block" size="md" label="Cargando transmisiones..." />
        } @else if (state.filteredBroadcasts().length === 0) {
          <app-empty-state
            title="No hay transmisiones en esta vista"
            description="Crea una nueva transmisión y pega tus enlaces de YouTube, Facebook o TikTok para publicarla en /en-vivo." />
        } @else {
          @for (broadcast of state.filteredBroadcasts(); track broadcast.id) {
            <app-live-control-bar
              [broadcast]="broadcast"
              [canManage]="canManage()"
              [canDelete]="canDelete()"
              [busy]="state.saving()"
              (edit)="openEdit($event)"
              (goLive)="state.goLive($event)"
              (end)="state.end($event)"
              (archive)="state.archive($event)"
              (delete)="onDelete($event)"
              (copyLink)="onCopyPublicLink($event)" />
          }
        }
      </section>
    } @else if (activeView() === 'analytics') {
      <app-broadcast-analytics-dashboard
        [broadcasts]="state.broadcasts()"
        [selectedBroadcastId]="selectedAnalyticsId()"
        [overview]="state.overview()"
        [summary]="state.selectedAnalytics()"
        [loading]="state.analyticsLoading()"
        [canRecordManual]="canRecordManual()"
        (broadcastSelected)="onSelectAnalyticsBroadcast($event)"
        (daysChanged)="state.loadOverview($event)"
        (openManualModal)="openManualMetrics($event)"
        (exportCsv)="state.exportCsv($event)" />
    } @else {
      <app-prayer-requests-inbox
        [prayers]="state.prayers()"
        [loading]="state.prayersLoading()"
        [busy]="state.saving()"
        [canManage]="canManagePrayers()"
        (statusChanged)="onPrayerStatusChanged($event)" />
    }

    @if (manualModalBroadcast(); as target) {
      <app-manual-metrics-modal
        [broadcastTitle]="target.title"
        [saving]="state.saving()"
        (closed)="manualModalBroadcastId.set(null)"
        (submitted)="onSubmitManualMetrics(target.id, $event)" />
    }

    @if (drawerOpen()) {
      <app-broadcast-editor-drawer
        [editing]="editingBroadcast()"
        [saving]="state.saving()"
        [resolvingUrl]="state.resolvingUrl()"
        (closed)="closeDrawer()"
        (resolveRequested)="onResolveUrl($event)"
        (createSubmitted)="onCreate($event)"
        (updateSubmitted)="onUpdate($event)"
        (linkUpsertRequested)="onUpsertLink($event)"
        (linkRemoveRequested)="onRemoveLink($event)" />
    }
  `,
  styles: [`
    .notice-banner {
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-md);
      background-color: var(--accent-soft);
      color: var(--text-primary);
      font-size: 0.9rem;
      margin-bottom: var(--space-4);
    }

    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      margin-bottom: var(--space-4);
    }
  `]
})
export class BroadcastingWorkspacePageComponent implements OnInit {
  protected readonly state = inject(BroadcastingStateService);
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);

  @ViewChild(BroadcastEditorDrawerComponent)
  private editorDrawer?: BroadcastEditorDrawerComponent;

  protected readonly activeView = signal<WorkspaceView>('broadcasts');
  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly selectedAnalyticsId = signal<string | null>(null);
  protected readonly manualModalBroadcastId = signal<string | null>(null);

  protected readonly editingBroadcast = computed<LiveBroadcast | null>(() => {
    const id = this.editingId();
    if (!id) return null;
    return this.state.broadcasts().find((b) => b.id === id) ?? null;
  });

  protected readonly manualModalBroadcast = computed<LiveBroadcast | null>(() => {
    const id = this.manualModalBroadcastId();
    if (!id) return null;
    return this.state.broadcasts().find((b) => b.id === id) ?? null;
  });

  protected readonly canManage = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.broadcasting.livesManage)
  );

  protected readonly canDelete = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.broadcasting.livesDelete)
  );

  protected readonly canReadAnalytics = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.broadcasting.analyticsRead)
  );

  protected readonly canRecordManual = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.broadcasting.analyticsRecordManual)
  );

  protected readonly canReadPrayers = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.broadcasting.prayersRead)
  );

  protected readonly canManagePrayers = computed(() =>
    this.permissionService.hasPermission(PERMISSIONS.broadcasting.prayersManage)
  );

  protected readonly filterTabs: readonly { value: StatusFilter; label: string }[] = [
    { value: 'All', label: 'Todas' },
    { value: 'Live', label: 'En vivo' },
    { value: 'Scheduled', label: 'Programadas' },
    { value: 'Ended', label: 'Finalizadas' },
    { value: 'Draft', label: 'Borradores' },
    { value: 'Archived', label: 'Archivadas' }
  ];

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.state.load(ministryId);
    }
  }

  protected openCreate(): void {
    this.state.clearMessages();
    this.editingId.set(null);
    this.drawerOpen.set(true);
  }

  protected openEdit(broadcast: LiveBroadcast): void {
    this.state.clearMessages();
    this.editingId.set(broadcast.id);
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.editingId.set(null);
  }

  protected onResolveUrl(url: string): void {
    this.state.resolveUrl(url, (resolved) => {
      this.editorDrawer?.applyResolvedUrl(resolved);
    });
  }

  protected onCreate(request: CreateBroadcastRequest): void {
    this.state.create(request, () => this.closeDrawer());
  }

  protected onUpdate(payload: { broadcastId: string; request: UpdateBroadcastRequest }): void {
    this.state.update(payload.broadcastId, payload.request, () => this.closeDrawer());
  }

  protected onUpsertLink(payload: { broadcastId: string; request: UpsertPlatformLinkRequest }): void {
    this.state.upsertLink(payload.broadcastId, payload.request);
  }

  protected onRemoveLink(payload: { broadcastId: string; platform: LivePlatform }): void {
    this.state.removeLink(payload.broadcastId, payload.platform);
  }

  protected onDelete(broadcastId: string): void {
    if (window.confirm('¿Eliminar esta transmisión? Esta acción no se puede deshacer.')) {
      this.state.delete(broadcastId);
    }
  }

  protected onCopyPublicLink(slug: string): void {
    const url = `${window.location.origin}/en-vivo/${slug}`;
    void navigator.clipboard?.writeText(url);
  }

  protected openAnalyticsTab(): void {
    this.activeView.set('analytics');
    if (!this.state.overview()) {
      this.state.loadOverview(30);
    }
    if (!this.selectedAnalyticsId()) {
      const first = this.state.broadcasts()[0];
      if (first) {
        this.selectedAnalyticsId.set(first.id);
        this.state.loadBroadcastAnalytics(first.id);
      }
    }
  }

  protected onSelectAnalyticsBroadcast(broadcastId: string): void {
    this.selectedAnalyticsId.set(broadcastId);
    this.state.loadBroadcastAnalytics(broadcastId);
  }

  protected openManualMetrics(broadcastId: string): void {
    this.manualModalBroadcastId.set(broadcastId);
  }

  protected onSubmitManualMetrics(broadcastId: string, request: RecordManualMetricsRequest): void {
    this.state.recordManualMetrics(broadcastId, request, () => {
      this.manualModalBroadcastId.set(null);
    });
  }

  protected openPrayersTab(): void {
    this.activeView.set('prayers');
    this.state.loadPrayers();
  }

  protected onPrayerStatusChanged(payload: { id: string; status: PrayerRequestStatus }): void {
    this.state.updatePrayerStatus(payload.id, payload.status);
  }
}
