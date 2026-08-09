import { apiRequest } from '../client';
import type { Contact, NotificationRecord, NotificationType, StartCallResult } from '../types';

/** Page 3 (Communication) — contact list, each row has a call + reminder button. */
export function listContacts(patientId: string) {
  return apiRequest<Contact[]>('/contacts', { query: { patient_id: patientId } });
}

/** Page 3 — phone button → real dial/VoIP session. */
export function startCall(input: { caller_id: string; patient_id: string; phone_number: string }) {
  return apiRequest<StartCallResult>('/calls/start', { method: 'POST', body: input });
}

export function endCall(callId: string) {
  return apiRequest<{ status: string }>(`/calls/${callId}/end`, { method: 'POST' });
}

/** Page 3 — per-contact reminder button → SMS / app / email / push. */
export function sendNotification(input: {
  receiver_id: string;
  type: NotificationType;
  message: string;
  scheduled_time?: string;
  patient_id?: string;
}) {
  return apiRequest<NotificationRecord>('/notifications/send', { method: 'POST', body: input });
}

export function listNotifications(receiverId?: string) {
  return apiRequest<NotificationRecord[]>('/notifications', { query: { receiver_id: receiverId } });
}
