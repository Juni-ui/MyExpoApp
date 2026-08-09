import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess } from '../services/access.js';
import { nowIso, parseJson } from '../utils/helpers.js';
import { ok } from '../utils/response.js';

export const scheduleRouter = Router();

scheduleRouter.use(requireAuth);

function serialize(row: Record<string, unknown>) {
  return {
    patient_id: row.patient_id,
    reminder_times: parseJson<string[]>(row.reminder_times_json as string, []),
    medication_times: parseJson<string[]>(row.medication_times_json as string, []),
    meal_times: parseJson<string[]>(row.meal_times_json as string, []),
    glucose_check_times: parseJson<string[]>(row.glucose_check_times_json as string, []),
    quiet_hours: parseJson(row.quiet_hours_json as string, []),
    updated_at: row.updated_at,
  };
}

/** GET /schedule/{patient_id} — Settings → Time Settings. */
scheduleRouter.get('/:patientId', (req, res, next) => {
  try {
    assertPatientAccess(req, req.params.patientId);
    const db = getDb();
    let row = db
      .prepare('SELECT * FROM patient_schedules WHERE patient_id = ?')
      .get(req.params.patientId) as Record<string, unknown> | undefined;

    if (!row) {
      db.prepare('INSERT INTO patient_schedules (patient_id) VALUES (?)').run(req.params.patientId);
      row = db
        .prepare('SELECT * FROM patient_schedules WHERE patient_id = ?')
        .get(req.params.patientId) as Record<string, unknown>;
    }

    return ok(res, serialize(row));
  } catch (err) {
    return next(err);
  }
});

const scheduleSchema = z.object({
  reminder_times: z.array(z.string()).optional(),
  medication_times: z.array(z.string()).optional(),
  meal_times: z.array(z.string()).optional(),
  glucose_check_times: z.array(z.string()).optional(),
  quiet_hours: z.array(z.object({ start: z.string(), end: z.string() })).optional(),
});

/** PUT /schedule/{patient_id} — Settings → Time Settings → save changes. */
scheduleRouter.put('/:patientId', validateBody(scheduleSchema), (req, res, next) => {
  try {
    assertPatientAccess(req, req.params.patientId);
    const db = getDb();
    const body = req.body as z.infer<typeof scheduleSchema>;

    const existing = db
      .prepare('SELECT * FROM patient_schedules WHERE patient_id = ?')
      .get(req.params.patientId) as Record<string, unknown> | undefined;

    const merged = {
      reminder_times: body.reminder_times ?? parseJson(existing?.reminder_times_json as string, []),
      medication_times:
        body.medication_times ?? parseJson(existing?.medication_times_json as string, []),
      meal_times: body.meal_times ?? parseJson(existing?.meal_times_json as string, []),
      glucose_check_times:
        body.glucose_check_times ?? parseJson(existing?.glucose_check_times_json as string, []),
      quiet_hours: body.quiet_hours ?? parseJson(existing?.quiet_hours_json as string, []),
    };

    db.prepare(
      `INSERT INTO patient_schedules
         (patient_id, reminder_times_json, medication_times_json, meal_times_json, glucose_check_times_json, quiet_hours_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(patient_id) DO UPDATE SET
         reminder_times_json = excluded.reminder_times_json,
         medication_times_json = excluded.medication_times_json,
         meal_times_json = excluded.meal_times_json,
         glucose_check_times_json = excluded.glucose_check_times_json,
         quiet_hours_json = excluded.quiet_hours_json,
         updated_at = excluded.updated_at`,
    ).run(
      req.params.patientId,
      JSON.stringify(merged.reminder_times),
      JSON.stringify(merged.medication_times),
      JSON.stringify(merged.meal_times),
      JSON.stringify(merged.glucose_check_times),
      JSON.stringify(merged.quiet_hours),
      nowIso(),
    );

    const row = db
      .prepare('SELECT * FROM patient_schedules WHERE patient_id = ?')
      .get(req.params.patientId) as Record<string, unknown>;

    return ok(res, serialize(row));
  } catch (err) {
    return next(err);
  }
});
