import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess } from '../services/access.js';
import { id } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const mealPlansRouter = Router();

mealPlansRouter.use(requireAuth);

/** GET /meal-plans/{patient_id} — Settings → Meal Plan. */
mealPlansRouter.get('/:patientId', (req, res, next) => {
  try {
    assertPatientAccess(req, req.params.patientId);
    const rows = getDb()
      .prepare(
        `SELECT * FROM meal_plans WHERE patient_id = ? ORDER BY date DESC, reminder_time ASC`,
      )
      .all(req.params.patientId);
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
});

const mealPlanSchema = z.object({
  patient_id: z.string().min(1),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  carbs: z.number().nonnegative(),
  calories: z.number().nonnegative().optional(),
  sugar: z.number().nonnegative().optional(),
  reminder_time: z.string().optional(),
  date: z.string().optional(),
  notes: z.string().optional(),
});

/** POST /meal-plans — Settings → Meal Plan → add planned meal + reminder. */
mealPlansRouter.post('/', validateBody(mealPlanSchema), (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof mealPlanSchema>;
    assertPatientAccess(req, body.patient_id);

    const mealId = id('meal');
    getDb()
      .prepare(
        `INSERT INTO meal_plans
         (id, patient_id, meal_type, carbs_g, calories, sugar_g, reminder_time, date, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        mealId,
        body.patient_id,
        body.meal_type,
        body.carbs,
        body.calories ?? null,
        body.sugar ?? null,
        body.reminder_time ?? null,
        body.date ?? null,
        body.notes ?? null,
      );

    return created(res, getDb().prepare('SELECT * FROM meal_plans WHERE id = ?').get(mealId));
  } catch (err) {
    return next(err);
  }
});
