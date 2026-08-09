import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess } from '../services/access.js';
import { id } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const activitiesRouter = Router();

activitiesRouter.use(requireAuth);

/** GET /activity/{patient_id} — Settings → Physical Activity log. */
activitiesRouter.get('/:patientId', (req, res, next) => {
  try {
    assertPatientAccess(req, req.params.patientId);
    const rows = getDb()
      .prepare(`SELECT * FROM activities WHERE patient_id = ? ORDER BY date DESC LIMIT 100`)
      .all(req.params.patientId);

    const summary = getDb()
      .prepare(
        `SELECT COALESCE(SUM(duration_minutes), 0) AS total_minutes,
                COALESCE(SUM(calories), 0) AS total_calories,
                COUNT(*) AS session_count
         FROM activities WHERE patient_id = ? AND date >= date('now', '-7 days')`,
      )
      .get(req.params.patientId);

    return ok(res, { records: rows, weekly_summary: summary });
  } catch (err) {
    return next(err);
  }
});

const createActivitySchema = z.object({
  patient_id: z.string().min(1),
  activity_type: z.string().min(1),
  duration: z.number().positive(),
  date: z.string().min(1),
  calories: z.number().nonnegative().optional(),
  heart_rate: z.number().positive().optional(),
  frequency: z.string().optional(),
  notes: z.string().optional(),
});

/** POST /activity — Settings → Physical Activity → add a session. */
activitiesRouter.post('/', validateBody(createActivitySchema), (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createActivitySchema>;
    assertPatientAccess(req, body.patient_id);

    const activityId = id('act');
    getDb()
      .prepare(
        `INSERT INTO activities
         (id, patient_id, activity_type, duration_minutes, date, calories, heart_rate, frequency, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        activityId,
        body.patient_id,
        body.activity_type,
        body.duration,
        body.date,
        body.calories ?? null,
        body.heart_rate ?? null,
        body.frequency ?? null,
        body.notes ?? null,
      );

    return created(res, getDb().prepare('SELECT * FROM activities WHERE id = ?').get(activityId));
  } catch (err) {
    return next(err);
  }
});
