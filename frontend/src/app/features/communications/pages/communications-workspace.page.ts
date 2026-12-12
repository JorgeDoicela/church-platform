import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { HasPermissionDirective } from '../../../core/rbac/has-permission.directive';
import { PERMISSIONS } from '../../../core/rbac/permissions.constants';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { AudioAlignerPanelComponent } from '../components/audio-aligner-panel.component';
import { CoordinationBoardComponent } from '../components/coordination-board.component';
import { MediaJobsPanelComponent } from '../components/media-jobs-panel.component';
import { VideoCutterPanelComponent } from '../components/video-cutter-panel.component';
import { CommunicationsStateService } from '../services/communications-state.service';

type WorkspaceTab = 'coordination' | 'tools' | 'library' | 'jobs';

@Component({
  selector: 'app-communications-workspace-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HasPermissionDirective,
    PageHeaderComponent,
    ErrorBannerComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    CoordinationBoardComponent,
    VideoCutterPanelComponent,
    AudioAlignerPanelComponent,
    MediaJobsPanelComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Communications Ministry"
      subtitle="Coordination board, video cutting, audio alignment, external downloads and temporary media processing.">
      @if (state.hasActiveJobs()) {
        <app-status-badge label="Processing active" tone="info" />
      }
      <button type="button" class="btn btn-secondary" (click)="state.refreshJobs()">Refresh</button>
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    <nav class="tabs" role="tablist" aria-label="Communications sections">
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'coordination'" (click)="activeTab.set('coordination')">
        Coordination Board
      </button>
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'tools'" (click)="activeTab.set('tools')">
        Video & Audio Tools
      </button>
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'library'" (click)="activeTab.set('library')">
        Assets & Downloads
      </button>
      <button type="button" role="tab" class="tab" [class.active]="activeTab() === 'jobs'" (click)="activeTab.set('jobs')">
        Job Queue ({{ state.jobs().length }})
      </button>
    </nav>

    @if (state.loading()) {
      <div class="card" role="status">Loading ministry workspace...</div>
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
        }

        @case ('library') {
          <div class="stack">
            <section class="card stack-sm" *appHasPermission="permissions.communications.assetsUpload">
              <h2 class="panel-title">Upload Temporary Media for Processing</h2>
              <input class="input" type="file" (change)="onFileSelected($event)" aria-label="Select media file to upload" />
            </section>

            <section class="card stack-sm" *appHasPermission="permissions.communications.mediaDownloadExternal">
              <h2 class="panel-title">Download External Resource</h2>
              <form [formGroup]="downloadForm" (ngSubmit)="submitExternalDownload()" class="download-form">
                <input class="input" type="url" formControlName="sourceUrl" placeholder="https://..." aria-label="Source URL" />
                <input class="input" type="text" formControlName="outputFileName" placeholder="resource.mp4" aria-label="Output filename" />
                <button type="submit" class="btn btn-primary" [disabled]="downloadForm.invalid">Enqueue Download</button>
              </form>
            </section>

            <section class="card stack-sm">
              <h2 class="panel-title">Temporary Media Queue & Outputs</h2>
              @if (state.assets().length === 0) {
                <app-empty-state title="No temporary files available" description="Upload a video/audio file or enqueue an external download to process and download the result." />
              } @else {
                <div class="stack-sm">
                  @for (asset of state.assets(); track asset.id) {
                    <div class="list-row">
                      <div>
                        <strong>{{ asset.fileName }}</strong>
                        <div class="text-muted mono">{{ asset.assetType }} - {{ asset.status }}</div>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="state.downloadAsset(asset.id)">
                        Download
                      </button>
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
            (downloadOutput)="state.downloadAsset($event)" />
        }
      }
    }
  `,
  styles: [`
    .download-form { display: grid; grid-template-columns: 1.5fr 1fr auto; gap: var(--space-3); }
    @media (max-width: 960px) {
      .download-form { grid-template-columns: 1fr; }
    }
  `]
})
export class CommunicationsWorkspacePageComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  protected readonly state = inject(CommunicationsStateService);

  protected readonly permissions = PERMISSIONS;
  protected readonly activeTab = signal<WorkspaceTab>('coordination');

  protected readonly downloadForm = this.fb.nonNullable.group({
    sourceUrl: ['', [Validators.required]],
    outputFileName: ['', [Validators.required, Validators.maxLength(255)]]
  });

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
    const file = input.files?.[0];
    if (!file) return;

    const assetType = file.type.startsWith('video/')
      ? 'Video'
      : file.type.startsWith('audio/')
        ? 'Audio'
        : file.type.startsWith('image/')
          ? 'Image'
          : 'Document';

    this.state.uploadAsset(file, assetType);
    input.value = '';
  }

  protected submitExternalDownload(): void {
    if (this.downloadForm.invalid) return;
    const { sourceUrl, outputFileName } = this.downloadForm.getRawValue();
    this.state.enqueueExternalDownload({
      mediaProjectId: this.state.selectedProjectId(),
      sourceUrl,
      outputFileName
    });
    this.downloadForm.reset({ sourceUrl: '', outputFileName: '' });
    this.activeTab.set('jobs');
  }
}
