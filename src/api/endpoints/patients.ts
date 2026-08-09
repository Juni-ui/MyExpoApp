import { apiRequest } from '../client';
import type { CreateHealthRecordInput, HealthRecord, PatientDetail } from '../types';

/** Page 1 (Patient Overview) — avatar arrow button → patient detail page. */
export function getPatientDetail(patientId: string) {
  return apiRequest<PatientDetail>(`/patients/${patientId}`);
}

/** Page 1 — "+" button → add a new health record (glucose/insulin/meal/exercise/symptoms/notes). */
export function addHealthRecord(patientId: string, input: CreateHealthRecordInput) {
  return apiRequest<HealthRecord>(`/patients/${patientId}/records`, {
    method: 'POST',
    body: input,
  });
}

export function listHealthRecords(
  patientId: string,
  query?: { record_type?: string; from?: string; to?: string; limit?: number },
) {
  return apiRequest<HealthRecord[]>(`/patients/${patientId}/records`, { query });
}
