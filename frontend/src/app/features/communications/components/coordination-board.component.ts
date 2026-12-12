import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CoordinationTask,
  CoordinationTaskStatus,
  CreateCoordinationTaskRequest,
  TaskPriority
} from '../models/communications.models';
import { BadgeTone, StatusBadgeComponent } from '../../../shared/components/status-badge.component';

const COLUMNS: readonly { status: CoordinationTaskStatus; label: string }[] = [
  { status: 'Backlog', label: 'Backlog' },
  { status: 'InProgress', label: 'In Progress' },
  { status: 'InReview', label: 'In Review' },
  { status: 'Done', label: 'Done' }
];

@Component({
  selector: 'app-coordination-board',
  standalone: true,
  imports: [ReactiveFormsModule, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stack" aria-labelledby="board-heading">
      <div class="card stack-sm">
        <h2 id="board-heading" class="panel-title">Team Coordination</h2>
        <form [formGroup]="form" (ngSubmit)="submitTask()" class="board-create-form">
          <input class="input" type="text" formControlName="title" placeholder="New task title (e.g., Cut Sunday sermon reel)" aria-label="Task title" />
          <select class="input" formControlName="priority" aria-label="Task priority">
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
          <button type="submit" class="btn btn-primary" [disabled]="form.invalid">Add Task</button>
        </form>
      </div>

      <div class="grid-4">
        @for (col of columns; track col.status) {
          <div class="card stack-sm">
            <div class="column-header">
              <h3 class="eyebrow">{{ col.label }}</h3>
              <span class="text-muted mono">{{ groupedTasks()[col.status].length }}</span>
            </div>

            <div class="stack-sm">
              @for (task of groupedTasks()[col.status]; track task.id) {
                <article class="task-card stack-sm">
                  <div class="task-top">
                    <span class="task-title">{{ task.title }}</span>
                    <app-status-badge [label]="task.priority" [tone]="priorityTone(task.priority)" />
                  </div>
                  @if (task.description) {
                    <p class="text-muted">{{ task.description }}</p>
                  }
                  <select
                    class="input"
                    [value]="task.status"
                    aria-label="Move task status"
                    (change)="onStatusChange(task.id, $event)">
                    @for (target of columns; track target.status) {
                      <option [value]="target.status">{{ target.label }}</option>
                    }
                  </select>
                </article>
              }
            </div>
          </div>
        }
      </div>
    </section>
  `,
  styles: [`
    .board-create-form { display: grid; grid-template-columns: 1fr 140px auto; gap: var(--space-3); }
    .column-header { display: flex; justify-content: space-between; align-items: center; }
    .task-card {
      padding: var(--space-3);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      background-color: var(--surface-canvas);
    }
    .task-top { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-2); }
    .task-title { font-size: 0.875rem; font-weight: 600; }
    @media (max-width: 720px) {
      .board-create-form { grid-template-columns: 1fr; }
    }
  `]
})
export class CoordinationBoardComponent {
  private readonly fb = inject(FormBuilder);

  readonly tasks = input.required<CoordinationTask[]>();
  readonly projectId = input<string | null>(null);
  readonly createTask = output<CreateCoordinationTaskRequest>();
  readonly moveTask = output<{ taskId: string; status: CoordinationTaskStatus }>();

  protected readonly columns = COLUMNS;

  protected readonly groupedTasks = computed<Record<CoordinationTaskStatus, CoordinationTask[]>>(() => {
    const groups: Record<CoordinationTaskStatus, CoordinationTask[]> = {
      Backlog: [],
      InProgress: [],
      InReview: [],
      Done: []
    };

    for (const task of this.tasks()) {
      groups[task.status].push(task);
    }

    return groups;
  });

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    priority: ['Medium' as TaskPriority]
  });

  protected submitTask(): void {
    if (this.form.invalid) return;

    const { title, priority } = this.form.getRawValue();
    this.createTask.emit({
      mediaProjectId: this.projectId(),
      title,
      description: '',
      priority,
      assignedUserId: null,
      dueDateUtc: null
    });

    this.form.reset({ title: '', priority: 'Medium' });
  }

  protected onStatusChange(taskId: string, event: Event): void {
    const status = (event.target as HTMLSelectElement).value as CoordinationTaskStatus;
    this.moveTask.emit({ taskId, status });
  }

  protected priorityTone(priority: TaskPriority): BadgeTone {
    switch (priority) {
      case 'Urgent': return 'danger';
      case 'High': return 'warning';
      case 'Medium': return 'info';
      default: return 'neutral';
    }
  }
}
