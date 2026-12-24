import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { HasPermissionDirective } from '../../../core/rbac/has-permission.directive';
import { PermissionService } from '../../../core/rbac/permission.service';
import { PERMISSIONS } from '../../../core/rbac/permissions.constants';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { AudioAlignerPanelComponent } from '../components/audio-aligner-panel.component';
import { BatchAudioNormalizerPanelComponent } from '../components/batch-audio-normalizer-panel.component';
import { CoordinationBoardComponent } from '../components/coordination-board.component';
import { MediaJobsPanelComponent } from '../components/media-jobs-panel.component';
import { SocialVideoDownloaderPanelComponent } from '../components/social-video-downloader-panel.component';
import { VideoCutterPanelComponent } from '../components/video-cutter-panel.component';
import {
  EnqueueBatchAudioNormalizeRequest,
  EnqueueExternalDownloadRequest,
  MediaAssetStatus,
  MediaAssetType
} from '../models/communications.models';
import { CommunicationsStateService } from '../services/communications-state.service';

type WorkspaceTab = 'coordination' | 'tools' | 'library' | 'jobs';

@Component({
  selector: 'app-communications-workspace-page',
  standalone: true,
  imports: [
    HasPermissionDirective,
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    CoordinationBoardComponent,
    SocialVideoDownloaderPanelComponent,
    BatchAudioNormalizerPanelComponent,
    VideoCutterPanelComponent,
    AudioAlignerPanelComponent,
    MediaJobsPanelComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Ministerio de Comunicaciones"
      subtitle="Herramientas de video y audio, archivos temporales y coordinación del equipo.">
      @if (state.hasActiveJobs()) {
        <app-status-badge label="Procesamiento activo" tone="info" />
      }
      <button type="button" class="btn btn-secondary" (click)="state.refreshJobs()">Actualizar</button>
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    <nav class="tabs" role="tablist" aria-label="Secciones de comunicaciones">
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'coordination'" (click)="activeTab.set('coordination')">
        Tablero de Coordinación
      </button>
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'tools'" (click)="activeTab.set('tools')">
        Herramientas de Video y Audio
      </button>
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'library'" (click)="activeTab.set('library')">
        Archivos y Descargas ({{ state.assets().length }})
      </button>
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'jobs'" (click)="activeTab.set('jobs')">
        Cola de Procesos ({{ state.jobs().length }})
      </button>
    </nav>

    @if (state.loading()) {
      <div class="card" role="status">Cargando espacio de trabajo...</div>
    } @else {
      @switch (activeTab()) {
        @case ('coordination') {
          <app-coordination-board
            [tasks]="state.tasks()"
            [projectId]="state.selectedProjectId()"
            (createTask)="state.createTask($event)"
            (moveTask)="state.updateTaskStatus($event.taskId, $event.status)" />
        }

        @case ('tools') {
          <div class="stack-lg">
            <ng-container *appHasPermission="permissions.communications.mediaDownloadExternal">
              <app-social-video-downloader-panel
                [projectId]="state.selectedProjectId()"
                [inspecting]="state.inspectingMedia()"
                [metadata]="state.inspectedMedia()"
                (inspectUrl)="state.inspectExternalMedia($event)"
                (clearMetadata)="state.clearInspectedMedia()"
                (submitDownload)="onSubmitExternalDownload($event)" />
            </ng-container>

            <ng-container *appHasPermission="permissions.communications.mediaAlignAudio">
              <app-batch-audio-normalizer-panel
                [assets]="state.normalizableAssets()"
                [projectId]="state.selectedProjectId()"
                [uploadingCount]="state.uploadingCount()"
                [canDelete]="canDeleteAssets()"
                [deleting]="state.deleting()"
                (uploadFiles)="state.uploadAssets($event)"
                (submitBatch)="onSubmitBatchNormalize($event)"
                (deleteAsset)="state.deleteAsset($event)"
                (deleteAssets)="state.deleteAssets($event)" />
            </ng-container>

            <div class="grid-2">
              <ng-container *appHasPermission="permissions.communications.mediaCut">
                <app-video-cutter-panel
                  [videoAssets]="state.videoAssets()"
                  [projectId]="state.selectedProjectId()"
                  (submitCut)="state.enqueueVideoCut($event)" />
              </ng-container>

              <ng-container *appHasPermission="permissions.communications.mediaAlignAudio">
                <app-audio-aligner-panel
                  [videoAssets]="state.videoAssets()"
                  [audioAssets]="state.audioAssets()"
                  [projectId]="state.selectedProjectId()"
                  (submitAlign)="state.enqueueAudioAlign($event)" />
              </ng-container>
            </div>
          </div>
        }

        @case ('library') {
          <div class="stack">
            <section class="card stack-sm" *appHasPermission="permissions.communications.assetsUpload">
              <h2 class="panel-title">Subir archivos multimedia temporales</h2>
              <input
                class="input"
                type="file"
                multiple
                (change)="onFileSelected($event)"
                aria-label="Seleccionar archivos multimedia para subir" />
            </section>

            <section class="card stack-sm">
              <h2 class="panel-title">Archivos temporales y resultados</h2>
              @if (state.assets().length === 0) {
                <app-empty-state
                  title="No hay archivos temporales disponibles"
                  description="Sube videos o audios o encola una descarga externa para procesarlos y descargar el resultado." />
              } @else {
                <div class="stack-sm">
                  @for (asset of state.assets(); track asset.id) {
                    <div class="list-row">
                      <div>
                        <strong>{{ asset.fileName }}</strong>
                        <div class="text-muted mono">{{ assetTypeLabel(asset.assetType) }} · {{ assetStatusLabel(asset.status) }}</div>
                      </div>
                      <div class="row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" (click)="state.downloadAsset(asset.id)">
                          Descargar
                        </button>
                        <button
                          *appHasPermission="permissions.communications.assetsDelete"
                          type="button"
                          class="btn btn-danger-outline btn-sm"
                          [disabled]="state.deleting()"
                          (click)="state.deleteAsset(asset.id)">
                          Eliminar
                        </button>
                      </div>
                    </div>
                  }
                </div>
              }
            </section>
          </div>
        }

        @case ('jobs') {
          <app-media-jobs-panel
            [jobs]="state.jobs()"
            (downloadOutput)="state.downloadAsset($event)"
            (downloadBatchZip)="state.downloadAssetsZip($event.assetIds, $event.archiveName)" />
        }
      }
    }
  `,
  styles: [`
    .row-actions { display: inline-flex; align-items: center; gap: var(--space-2); }
    .btn-danger-outline { background-color: transparent; border-color: var(--status-danger-text); color: var(--status-danger-text); }
    .btn-danger-outline:hover:not(:disabled) { background-color: var(--status-danger-bg); }
  `]
})
export class CommunicationsWorkspacePageComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);
  protected readonly state = inject(CommunicationsStateService);

  protected readonly permissions = PERMISSIONS;
  protected readonly activeTab = signal<WorkspaceTab>('tools');

  protected canDeleteAssets(): boolean {
    return this.permissionService.hasPermission(PERMISSIONS.communications.assetsDelete);
  }

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.state.loadWorkspace(ministryId);
    }
  }

  ngOnDestroy(): void {
    this.state.stopPolling();
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    if (files.length > 0) {
      this.state.uploadAssets(files);
    }
    input.value = '';
  }

  protected onSubmitBatchNormalize(request: EnqueueBatchAudioNormalizeRequest): void {
    this.state.enqueueBatchAudioNormalize(request, () => this.activeTab.set('jobs'));
  }

  protected onSubmitExternalDownload(request: EnqueueExternalDownloadRequest): void {
    this.state.enqueueExternalDownload(request, () => this.activeTab.set('jobs'));
  }

  protected assetTypeLabel(type: MediaAssetType): string {
    switch (type) {
      case 'Video': return 'Video';
      case 'Audio': return 'Audio';
      case 'Image': return 'Imagen';
      case 'Document': return 'Documento';
    }
  }

  protected assetStatusLabel(status: MediaAssetStatus): string {
    switch (status) {
      case 'Ready': return 'Listo';
      case 'PendingUpload': return 'Subiendo';
      case 'Archived': return 'Archivado';
      case 'Failed': return 'Error';
    }
  }
}
