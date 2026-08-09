export type Role = 'parent' | 'teacher' | 'patient' | 'doctor' | 'admin';

export type User = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatar_url: string | null;
  role: Role;
  location: string | null;
};

export type AuthTokens = {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: string;
  user: User;
};

export type RecordType =
  | 'blood_glucose'
  | 'insulin_dosage'
  | 'meal'
  | 'exercise'
  | 'symptoms'
  | 'notes'
  | 'oxygen'
  | 'heart_rate'
  | 'weight';

export type HealthRecord = {
  id: string;
  patient_id: string;
  record_type: RecordType;
  value: number | null;
  unit: string | null;
  notes: string | null;
  meta_json: string;
  recorded_at: string;
  created_by: string | null;
};

export type CreateHealthRecordInput = {
  record_type: RecordType;
  value?: number;
  unit?: string;
  timestamp?: string;
  notes?: string;
  meta?: Record<string, unknown>;
};

export type InsulinPlanSummary = {
  id: string;
  insulin_type: string;
  dosage: number;
  unit: string;
  frequency: string;
  time_schedule: string;
  meal_slot: string | null;
};

export type PatientDetail = {
  patient: { id: string; display_name: string; avatar_url: string | null };
  diabetes_type: 'T1DM' | 'T2DM' | 'gestational' | 'other';
  age: number;
  birth_date: string;
  health_status: 'stable' | 'attention' | 'critical' | 'unknown';
  glucose_summary: {
    current: number | null;
    unit: string;
    updated_at: string | null;
    source: 'cgm' | 'manual' | null;
    target_min: number;
    target_max: number;
    avg_24h: number | null;
    min_24h: number | null;
    max_24h: number | null;
    readings_24h: number;
  };
  insulin_info: {
    target_units_today: number;
    done_units_today: number;
    progress_pct: number;
    active_plans: InsulinPlanSummary[];
  };
  body_metrics: {
    weight_lb: number | null;
    height_cm: number | null;
    oxygen_pct: number | null;
  };
  recent_records: HealthRecord[];
};

export type TaskStatus = 'in_progress' | 'completed' | 'overdue' | 'cancelled';

export type Task = {
  task_id: string;
  title: string;
  description: string | null;
  due_date: string;
  status: TaskStatus;
  reminder_time: string | null;
  related_patient: string;
  category: string | null;
  progress_pct: number;
};

export type CreateTaskInput = {
  patient_id: string;
  title: string;
  description?: string;
  due_date: string;
  reminder_time?: string;
  category?: string;
};

export type CalendarResponse = {
  date: string;
  week: string[];
  daily_records: HealthRecord[];
  glucose_measurements: HealthRecord[];
  appointments: Array<{
    id: string;
    title: string;
    starts_at: string;
    ends_at: string | null;
    location: string | null;
    notes: string | null;
  }>;
  reminders: Array<{
    id: string;
    title: string;
    remind_at: string;
    channel: 'app' | 'sms' | 'email' | 'push';
    completed: boolean;
  }>;
};

export type TimelineEntry = {
  id: string;
  title: string;
  body: string;
  active: boolean;
  occurred_on: string;
};

export type Contact = {
  user_id: string;
  name: string;
  phone: string | null;
  avatar_url: string | null;
  role: Role;
  relationship: string;
};

export type StartCallResult = {
  call_id: string;
  status: 'initiated' | 'ringing' | 'active' | 'ended' | 'declined' | 'failed';
  dial_url: string;
  started_at: string;
};

export type NotificationType = 'sms' | 'app' | 'email' | 'push';

export type NotificationRecord = {
  id: string;
  receiver_id: string;
  patient_id: string | null;
  type: NotificationType;
  message: string;
  scheduled_time: string | null;
  status: 'queued' | 'scheduled' | 'sent' | 'failed' | 'cancelled';
  sent_at: string | null;
};

export type InsulinPlan = {
  id: string;
  patient_id: string;
  insulin_type: string;
  dosage: number;
  unit: string;
  frequency: string;
  time_schedule: string;
  target_glucose_min: number | null;
  target_glucose_max: number | null;
  meal_slot: string | null;
  active: number;
};

export type CreateInsulinPlanInput = {
  patient_id: string;
  insulin_type: string;
  dosage: number;
  unit?: string;
  frequency: string;
  time_schedule: string;
  target_glucose_range?: { min: number; max: number };
  meal_slot?: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'basal' | 'correction';
};

export type ActivityRecord = {
  id: string;
  patient_id: string;
  activity_type: string;
  duration_minutes: number;
  date: string;
  calories: number | null;
  heart_rate: number | null;
  frequency: string | null;
  notes: string | null;
};

export type CreateActivityInput = {
  patient_id: string;
  activity_type: string;
  duration: number;
  date: string;
  calories?: number;
  heart_rate?: number;
  frequency?: string;
  notes?: string;
};

export type MealPlan = {
  id: string;
  patient_id: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  carbs_g: number;
  calories: number | null;
  sugar_g: number | null;
  reminder_time: string | null;
  date: string | null;
  notes: string | null;
};

export type CreateMealPlanInput = {
  patient_id: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  carbs: number;
  calories?: number;
  sugar?: number;
  reminder_time?: string;
  date?: string;
  notes?: string;
};

export type PatientSchedule = {
  patient_id: string;
  reminder_times: string[];
  medication_times: string[];
  meal_times: string[];
  glucose_check_times: string[];
  quiet_hours: Array<{ start: string; end: string }>;
};

export type DeviceType = 'cgm' | 'insulin_pen' | 'smartwatch' | 'pump' | 'glucometer' | 'other';

export type Device = {
  id: string;
  patient_id: string;
  device_type: DeviceType;
  device_name: string;
  connection_status: 'connected' | 'disconnected' | 'pairing' | 'error';
  last_sync_time: string | null;
  data_source: string | null;
};

export type SettingsHome = {
  user: User;
  active_days: number;
  metrics: Array<{ id: string; label: string; value: string }>;
  menu: Array<{ id: string; title: string; subtitle: string; href: string }>;
  patients: Array<{ id: string; display_name: string; diabetes_type: string; health_status: string }>;
};
