import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess } from '../services/access.js';
import { forbidden, notFound } from '../utils/errors.js';
import { id, nowIso } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const insulinPlansRouter = Router();

insulinPlansRouter.use(requireAuth);

/** GET /insulin-plans/{patient_id} — Settings → Insulin Plan list. */
insulinPlansRouter.get('/:patientId', (req, res, next) => {
  try {
    assertPatientAccess(req, req.params.patientId);
    const rows = getDb()
      .prepare(
        `SELECT * FROM insulin_plans WHERE patient_id = ? ORDER BY created_at ASC`,
      )
      .all(req.params.patientId);
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
});

const insulinPlanSchema = z.object({
  patient_id: z.string().min(1),
  insulin_type: z.string().min(1),
  dosage: z.number().positive(),
  unit: z.string().default('U'),
  frequency: z.string().min(1),
  time_schedule: z.string().min(1),
  target_glucose_range: z
    .object({ min: z.number(), max: z.number() })
    .optional(),
  meal_slot: z
    .enum(['breakfast', 'lunch', 'dinner', 'snack', 'basal', 'correction'])
    .optional(),
});

/** POST /insulin-plans — Settings → Insulin Plan → "Add new dosage". */
insulinPlansRouter.post('/', validateBody(insulinPlanSchema), (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof insulinPlanSchema>;
    assertPatientAccess(req, body.patient_id);

    const planId = id('ins');
    getDb()
      .prepare(
        `INSERT INTO insulin_plans
         (id, patient_id, insulin_type, dosage, unit, frequency, time_schedule,
          target_glucose_min, target_glucose_max, meal_slot)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        planId,
        body.patient_id,
        body.insulin_type,
        body.dosage,
        body.unit,
        body.frequency,
        body.time_schedule,
        body.target_glucose_range?.min ?? null,
        body.target_glucose_range?.max ?? null,
        body.meal_slot ?? null,
      );

    return created(res, getDb().prepare('SELECT * FROM insulin_plans WHERE id = ?').get(planId));
  } catch (err) {
    return next(err);
  }
});

const updatePlanSchema = z.object({
  dosage: z.number().positive().optional(),
  frequency: z.string().optional(),
  time_schedule: z.string().optional(),
  insulin_type: z.string().optional(),
  active: z.boolean().optional(),
  target_glucose_range: z.object({ min: z.number(), max: z.number() }).optional(),
});

/** PUT /insulin-plans/{plan_id} — Settings → Insulin Plan → "Modify dosage". */
insulinPlansRouter.put('/:planId', validateBody(updatePlanSchema), (req, res, next) => {
  try {
    const db = getDb();
    const plan = db.prepare('SELECT * FROM insulin_plans WHERE id = ?').get(req.params.planId) as
      | Record<string, unknown>
      | undefined;
    if (!plan) throw notFound('Insulin plan');
    assertPatientAccess(req, plan.patient_id as string);

    const body = req.body as z.infer<typeof updatePlanSchema>;
    db.prepare(
      `UPDATE insulin_plans SET insulin_type = ?, dosage = ?, frequency = ?, time_schedule = ?,
       target_glucose_min = ?, target_glucose_max = ?, active = ?, updated_at = ? WHERE id = ?`,
    ).run(
      body.insulin_type ?? plan.insulin_type,
      body.dosage ?? plan.dosage,
      body.frequency ?? plan.frequency,
      body.time_schedule ?? plan.time_schedule,
      body.target_glucose_range?.min ?? plan.target_glucose_min,
      body.target_glucose_range?.max ?? plan.target_glucose_max,
      body.active != null ? Number(body.active) : plan.active,
      nowIso(),
      req.params.planId,
    );

    return ok(res, db.prepare('SELECT * FROM insulin_plans WHERE id = ?').get(req.params.planId));
  } catch (err) {
    return next(err);
  }
});

/** DELETE /insulin-plans/{plan_id} — Settings → Insulin Plan → "Delete plan". */
insulinPlansRouter.delete('/:planId', (req, res, next) => {
  try {
    const db = getDb();
    const plan = db.prepare('SELECT * FROM insulin_plans WHERE id = ?').get(req.params.planId) as
      | { patient_id: string }
      | undefined;
    if (!plan) throw notFound('Insulin plan');
    assertPatientAccess(req, plan.patient_id);

    db.prepare('DELETE FROM insulin_plans WHERE id = ?').run(req.params.planId);
    return ok(res, { deleted: true, id: req.params.planId });
  } catch (err) {
    return next(err);
  }
});
