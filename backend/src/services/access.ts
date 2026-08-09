import type { Request } from 'express';

import { getDb } from '../db/index.js';
import { forbidden, notFound, unauthorized } from '../utils/errors.js';

export function assertUser(req: Request) {
  if (!req.user) throw unauthorized();
  return req.user;
}

export function assertPatientAccess(req: Request, patientId: string) {
  const user = assertUser(req);
  const db = getDb();

  const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId) as
    | Record<string, unknown>
    | undefined;
  if (!patient) throw notFound('Patient');

  if (user.role === 'admin' || user.role === 'doctor') return patient;

  const link = db
    .prepare(
      `SELECT 1 FROM patient_caregivers WHERE patient_id = ? AND user_id = ?
       UNION
       SELECT 1 FROM patients WHERE id = ? AND user_id = ?`,
    )
    .get(patientId, user.id, patientId, user.id);

  if (!link) throw forbidden('You do not have access to this patient');
  return patient;
}

export function markOverdueTasks(patientId?: string) {
  const db = getDb();
  if (patientId) {
    db.prepare(
      `UPDATE tasks
       SET status = 'overdue', updated_at = datetime('now')
       WHERE patient_id = ?
         AND status = 'in_progress'
         AND datetime(due_date) < datetime('now')`,
    ).run(patientId);
  } else {
    db.prepare(
      `UPDATE tasks
       SET status = 'overdue', updated_at = datetime('now')
       WHERE status = 'in_progress'
         AND datetime(due_date) < datetime('now')`,
    ).run();
  }
}
