import { apiRequest } from '../client';
import type {
  ActivityRecord,
  CreateActivityInput,
  CreateInsulinPlanInput,
  CreateMealPlanInput,
  Device,
  DeviceType,
  InsulinPlan,
  MealPlan,
  SettingsHome,
  User,
} from '../types';

/** Settings → Account Settings. */
export function getUser(userId: string) {
  return apiRequest<User>(`/users/${userId}`);
}

export function updateUser(
  userId: string,
  patch: Partial<{
    name: string;
    email: string;
    phone: string;
    avatar_url: string | null;
    location: string;
    password: string;
  }>,
) {
  return apiRequest<User>(`/users/${userId}`, { method: 'PUT', body: patch });
}

/** Settings landing page — profile header, metric chips, and menu list. */
export function getSettingsHome(userId: string) {
  return apiRequest<SettingsHome>(`/users/${userId}/settings-home`);
}

/** Settings → Insulin Plan. */
export function listInsulinPlans(patientId: string) {
  return apiRequest<InsulinPlan[]>(`/insulin-plans/${patientId}`);
}

export function createInsulinPlan(input: CreateInsulinPlanInput) {
  return apiRequest<InsulinPlan>('/insulin-plans', { method: 'POST', body: input });
}

export function updateInsulinPlan(
  planId: string,
  patch: Partial<Omit<CreateInsulinPlanInput, 'patient_id'>> & { active?: boolean },
) {
  return apiRequest<InsulinPlan>(`/insulin-plans/${planId}`, { method: 'PUT', body: patch });
}

export function deleteInsulinPlan(planId: string) {
  return apiRequest<{ deleted: true; id: string }>(`/insulin-plans/${planId}`, { method: 'DELETE' });
}

/** Settings → Physical Activity. */
export function listActivities(patientId: string) {
  return apiRequest<{ records: ActivityRecord[]; weekly_summary: Record<string, number> }>(
    `/activity/${patientId}`,
  );
}

export function createActivity(input: CreateActivityInput) {
  return apiRequest<ActivityRecord>('/activity', { method: 'POST', body: input });
}

/** Settings → Meal Plan. */
export function listMealPlans(patientId: string) {
  return apiRequest<MealPlan[]>(`/meal-plans/${patientId}`);
}

export function createMealPlan(input: CreateMealPlanInput) {
  return apiRequest<MealPlan>('/meal-plans', { method: 'POST', body: input });
}

/** Settings → Equipment. */
export function listDevices(patientId: string) {
  return apiRequest<Device[]>(`/devices/${patientId}`);
}

export function connectDevice(input: {
  patient_id: string;
  device_type: DeviceType;
  device_name: string;
  data_source?: string;
}) {
  return apiRequest<Device>('/devices/connect', { method: 'POST', body: input });
}

export function syncDevice(deviceId: string) {
  return apiRequest<Device>(`/devices/${deviceId}/sync`, { method: 'POST' });
}

export function removeDevice(deviceId: string) {
  return apiRequest<{ deleted: true; id: string }>(`/devices/${deviceId}`, { method: 'DELETE' });
}
