import { apiRequest } from '../client';
import type {
  CalendarResponse,
  CreateTaskInput,
  PatientSchedule,
  Task,
  TaskStatus,
  TimelineEntry,
} from '../types';

/** Page 2 (Schedule) — tap the date header → full Calendar page. */
export function getCalendar(patientId: string, date?: string) {
  return apiRequest<CalendarResponse>(`/calendar/${patientId}`, { query: { date } });
}

/** Page 2 — journal/timeline feed rendered below the call banner. */
export function getTimeline(patientId: string) {
  return apiRequest<{ entries: TimelineEntry[] }>('/schedule/timeline', {
    query: { patient_id: patientId },
  });
}

/** Page 2 — status tabs: In Progress / Completed / All Due. */
export function listTasks(patientId: string, status: TaskStatus | 'all' = 'all') {
  return apiRequest<Task[]>('/tasks', { query: { patient_id: patientId, status } });
}

export function createTask(input: CreateTaskInput) {
  return apiRequest<Task>('/tasks', { method: 'POST', body: input });
}

export function updateTask(
  taskId: string,
  patch: Partial<Pick<Task, 'status' | 'progress_pct' | 'title' | 'description' | 'due_date' | 'reminder_time'>>,
) {
  return apiRequest<Task>(`/tasks/${taskId}`, { method: 'PATCH', body: patch });
}

/** Settings → Time Settings. */
export function getPatientSchedule(patientId: string) {
  return apiRequest<PatientSchedule>(`/schedule/${patientId}`);
}

export function updatePatientSchedule(patientId: string, patch: Partial<PatientSchedule>) {
  return apiRequest<PatientSchedule>(`/schedule/${patientId}`, { method: 'PUT', body: patch });
}
