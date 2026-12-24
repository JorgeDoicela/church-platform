import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import {
  DAY_OF_WEEK_OPTIONS,
  SCHEDULE_MODALITY_OPTIONS,
  ScheduleModality
} from '../../../shared/schedules/public-schedule.models';
import {
  formatTimeRange,
  getDayLabel,
  getModalityLabel,
  parseTimeParts
} from '../../../shared/schedules/public-schedule.utils';
import {
  CreateServiceScheduleRequest,
  ServiceScheduleAdmin,
  UpdateServiceScheduleRequest
} from '../models/schedules-admin.models';

@Component({
  selector: 'app-schedule-editor-drawer',
  standalone: true,
  imports: [FormsModule, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './schedule-editor-drawer.component.html',
  styleUrl: './schedule-editor-drawer.component.scss'
})
export class ScheduleEditorDrawerComponent implements OnInit {
  readonly schedule = input<ServiceScheduleAdmin | null>(null);
  readonly defaultDisplayOrder = input(1);
  readonly saving = input(false);

  readonly closed = output<void>();
  readonly created = output<CreateServiceScheduleRequest>();
  readonly updated = output<{ id: string; payload: UpdateServiceScheduleRequest }>();

  protected readonly dayOptions = DAY_OF_WEEK_OPTIONS;
  protected readonly modalityOptions = SCHEDULE_MODALITY_OPTIONS;

  protected readonly title = signal('');
  protected readonly badge = signal('');
  protected readonly description = signal('');
  protected readonly dayOfWeek = signal<number>(0);
  protected readonly startTime = signal('08:00');
  protected readonly endTime = signal('');
  protected readonly durationMinutes = signal<number>(90);
  protected readonly modality = signal<ScheduleModality>('InPerson');
  protected readonly location = signal('Templo Principal · IBSS');
  protected readonly meetingUrl = signal('');
  protected readonly audienceNote = signal('');
  protected readonly isActive = signal(true);
  protected readonly showInHeroSummary = signal(false);
  protected readonly displayOrder = signal<number>(1);
  protected readonly validationError = signal<string | null>(null);

  protected readonly isEditMode = computed(() => this.schedule() !== null);

  protected readonly computedDuration = computed<number | null>(() => {
    const start = this.startTime().trim();
    const end = this.endTime().trim();
    if (!start || !end) {
      return null;
    }
    const s = parseTimeParts(start);
    const e = parseTimeParts(end);
    const diff = e.hour * 60 + e.minute - (s.hour * 60 + s.minute);
    return diff > 0 ? diff : null;
  });

  protected readonly effectiveDuration = computed(() => this.computedDuration() ?? this.durationMinutes());

  protected readonly previewDayLabel = computed(() => getDayLabel(this.dayOfWeek(), true));
  protected readonly previewModalityLabel = computed(() => getModalityLabel(this.modality()));
  protected readonly previewTimeRange = computed(() =>
    formatTimeRange(this.startTime() || '08:00', this.endTime().trim() || null)
  );

  ngOnInit(): void {
    const existing = this.schedule();
    if (existing) {
      this.title.set(existing.title);
      this.badge.set(existing.badge);
      this.description.set(existing.description);
      this.dayOfWeek.set(existing.dayOfWeek);
      this.startTime.set(existing.startTime);
      this.endTime.set(existing.endTime ?? '');
      this.durationMinutes.set(existing.durationMinutes);
      this.modality.set(existing.modality);
      this.location.set(existing.location);
      this.meetingUrl.set(existing.meetingUrl ?? '');
      this.audienceNote.set(existing.audienceNote);
      this.isActive.set(existing.isActive);
      this.showInHeroSummary.set(existing.showInHeroSummary);
      this.displayOrder.set(existing.displayOrder);
      return;
    }

    this.displayOrder.set(this.defaultDisplayOrder());
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (!this.saving()) {
      this.closed.emit();
    }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.saving()) {
      this.closed.emit();
    }
  }

  protected onModalityChange(next: ScheduleModality): void {
    const prev = this.modality();
    this.modality.set(next);

    const loc = this.location().trim();
    if (next === 'Online' && (!loc || loc === 'Templo Principal · IBSS')) {
      this.location.set('Por Zoom');
    } else if (prev === 'Online' && next === 'InPerson' && loc === 'Por Zoom') {
      this.location.set('Templo Principal · IBSS');
    }
  }

  protected onSubmit(): void {
    this.validationError.set(null);

    const cleanTitle = this.title().trim();
    if (!cleanTitle) {
      this.validationError.set('El título de la reunión es obligatorio.');
      return;
    }

    const cleanStart = this.startTime().trim();
    if (!cleanStart) {
      this.validationError.set('La hora de inicio es obligatoria.');
      return;
    }

    const cleanEnd = this.endTime().trim() || null;
    if (cleanEnd) {
      const s = parseTimeParts(cleanStart);
      const e = parseTimeParts(cleanEnd);
      if (e.hour * 60 + e.minute <= s.hour * 60 + s.minute) {
        this.validationError.set('La hora de finalización debe ser posterior a la hora de inicio.');
        return;
      }
    }

    const duration = this.effectiveDuration();
    if (!Number.isFinite(duration) || duration < 15 || duration > 720) {
      this.validationError.set('La duración debe estar entre 15 y 720 minutos.');
      return;
    }

    const cleanLocation = this.location().trim();
    if (!cleanLocation) {
      this.validationError.set('La ubicación o plataforma es obligatoria.');
      return;
    }

    const cleanMeetingUrl =
      this.modality() === 'InPerson' ? null : this.meetingUrl().trim() || null;

    if (cleanMeetingUrl && !/^https?:\/\/.+/i.test(cleanMeetingUrl)) {
      this.validationError.set('El enlace de reunión debe comenzar con http:// o https://.');
      return;
    }

    const order = Math.max(0, Math.floor(Number(this.displayOrder()) || 0));

    const existing = this.schedule();
    if (existing) {
      this.updated.emit({
        id: existing.id,
        payload: {
          title: cleanTitle,
          badge: this.badge().trim(),
          description: this.description().trim(),
          dayOfWeek: this.dayOfWeek(),
          startTime: cleanStart,
          endTime: cleanEnd,
          durationMinutes: duration,
          modality: this.modality(),
          location: cleanLocation,
          meetingUrl: cleanMeetingUrl,
          audienceNote: this.audienceNote().trim(),
          isActive: this.isActive(),
          showInHeroSummary: this.showInHeroSummary(),
          displayOrder: order
        }
      });
      return;
    }

    this.created.emit({
      title: cleanTitle,
      badge: this.badge().trim(),
      description: this.description().trim(),
      dayOfWeek: this.dayOfWeek(),
      startTime: cleanStart,
      endTime: cleanEnd,
      durationMinutes: duration,
      modality: this.modality(),
      location: cleanLocation,
      meetingUrl: cleanMeetingUrl,
      audienceNote: this.audienceNote().trim(),
      isActive: this.isActive(),
      showInHeroSummary: this.showInHeroSummary(),
      displayOrder: order
    });
  }
}
