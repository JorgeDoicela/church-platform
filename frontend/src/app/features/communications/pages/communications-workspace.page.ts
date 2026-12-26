import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorBannerComponent } from '../../../shared/components/error-banner.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { CoordinationBoardComponent } from '../components/coordination-board.component';
import { CommunicationsStateService } from '../services/communications-state.service';

@Component({
  selector: 'app-communications-workspace-page',
  standalone: true,
  imports: [
    PageHeaderComponent,
    ErrorBannerComponent,
    CoordinationBoardComponent
  ],
  providers: [CommunicationsStateService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Ministerio de Comunicaciones"
      subtitle="Proyectos y tablero de coordinación del equipo.">
      <button type="button" class="btn btn-secondary" (click)="state.refreshWorkspace()">Actualizar</button>
    </app-page-header>

    <app-error-banner [message]="state.error()" />

    @if (state.loading()) {
      <div class="card" role="status">Cargando espacio de trabajo...</div>
    } @else {
      <app-coordination-board
        [tasks]="state.tasks()"
        [projectId]="state.selectedProjectId()"
        (createTask)="state.createTask($event)"
        (moveTask)="state.updateTaskStatus($event.taskId, $event.status)" />
    }
  `
})
export class CommunicationsWorkspacePageComponent implements OnInit {
  private readonly authService = inject(AuthService);
  protected readonly state = inject(CommunicationsStateService);

  ngOnInit(): void {
    const ministryId = this.authService.getMinistryIdByCode('communications');
    if (ministryId) {
      this.state.loadWorkspace(ministryId);
    }
  }
}
