export type CoordinationTaskStatus = 'Backlog' | 'InProgress' | 'InReview' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface MediaProject {
  id: string;
  ministryId: string;
  name: string;
  description: string;
  eventDateUtc: string | null;
  isArchived: boolean;
  createdAtUtc: string;
}

export interface CreateMediaProjectRequest {
  name: string;
  description: string;
  eventDateUtc: string | null;
}

export interface CoordinationTask {
  id: string;
  ministryId: string;
  mediaProjectId: string | null;
  title: string;
  description: string;
  status: CoordinationTaskStatus;
  priority: TaskPriority;
  assignedUserId: string | null;
  dueDateUtc: string | null;
  createdAtUtc: string;
}

export interface CreateCoordinationTaskRequest {
  mediaProjectId: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  assignedUserId: string | null;
  dueDateUtc: string | null;
}
