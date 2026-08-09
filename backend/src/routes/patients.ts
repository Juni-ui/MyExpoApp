import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess, assertUser } from '../services/access.js';
import { badRequest } from '../utils/errors.js';
import { ageFromBirthDate, id, nowIso, parseJson } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const patientsRouter = Router();

patientsRouter.use(requireAuth);

/**
 * GET /patients/{patient_id}
 * Page 1 (Patient Overview) — arrow button → full patient detail.
 * Aggregates: base info, diabetes type/age, glucose summary, insulin info,
 * health status, recent records.
 */
patientsRouter.get('/:patientId', (req, res, next) => {
  try {
    const patient = assertPatientAccess(req, req.params.patientId) as {
      id: string;
      display_name: string;
      avatar_url: string | null;
      diabetes_type: string;
      birth_date: string;
      weight_lb: number | null;
      height_cm: number | null;
      oxygen_pct: number | null;
      health_status: string;
      target_glucose_min: number;
      target_glucose_max: number;
      glucose_unit: string;
    };

    const db = getDb();

    const latestGlucose = db
      .prepare(
        `SELECT value, unit, recorded_at, meta_json FROM health_records
         WHERE patient_id = ? AND record_type = 'blood_glucose'
         ORDER BY recorded_at DESC LIMIT 1`,
      )
      .get(patient.id) as
      | { value: number; unit: string; recorded_at: string; meta_json: string }
      | undefined;

    const glucoseAgg = db
      .prepare(
        `SELECT AVG(value) AS avg_24h, MIN(value) AS min_24h, MAX(value) AS max_24h, COUNT(*) AS count_24h
         FROM health_records
         WHERE patient_id = ? AND record_type = 'blood_glucose'
           AND datetime(recorded_at) >= datetime('now', '-24 hours')`,
      )
      .get(patient.id) as {
      avg_24h: number | null;
      min_24h: number | null;
      max_24h: number | null;
      count_24h: number;
    };

    const insulinToday = db
      .prepare(
        `SELECT COALESCE(SUM(value), 0) AS done_units
         FROM health_records
         WHERE patient_id = ? AND record_type = 'insulin_dosage'
           AND date(recorded_at) = date('now')`,
      )
      .get(patient.id) as { done_units: number };

    const insulinTargetToday = db
      .prepare(
        `SELECT COALESCE(SUM(dosage), 0) AS target_units
         FROM insulin_plans WHERE patient_id = ? AND active = 1`,
      )
      .get(patient.id) as { target_units: number };

    const activePlans = db
      .prepare(
        `SELECT id, insulin_type, dosage, unit, frequency, time_schedule, meal_slot
         FROM insulin_plans WHERE patient_id = ? AND active = 1
         ORDER BY created_at ASC`,
      )
      .all(patient.id);

    const recentRecords = db
      .prepare(
        `SELECT id, record_type, value, unit, notes, recorded_at
         FROM health_records WHERE patient_id = ?
         ORDER BY recorded_at DESC LIMIT 10`,
      )
      .all(patient.id);

    const targetUnits = insulinTargetToday.target_units || 0;
    const doneUnits = insulinToday.done_units || 0;

    return ok(res, {
      patient: {
        id: patient.id,
        display_name: patient.display_name,
        avatar_url: patient.avatar_url,
      },
      diabetes_type: patient.diabetes_type,
      age: ageFromBirthDate(patient.birth_date),
      birth_date: patient.birth_date,
      health_status: patient.health_status,
      glucose_summary: {
        current: latestGlucose?.value ?? null,
        unit: latestGlucose?.unit ?? patient.glucose_unit,
        updated_at: latestGlucose?.recorded_at ?? null,
        source: latestGlucose ? parseJson<{ source?: string }>(latestGlucose.meta_json, {}).source ?? 'manual' : null,
        target_min: patient.target_glucose_min,
        target_max: patient.target_glucose_max,
        avg_24h: glucoseAgg.avg_24h != null ? Number(glucoseAgg.avg_24h.toFixed(1)) : null,
        min_24h: glucoseAgg.min_24h,
        max_24h: glucoseAgg.max_24h,
        readings_24h: glucoseAgg.count_24h,
      },
      insulin_info: {
        target_units_today: targetUnits,
        done_units_today: doneUnits,
        progress_pct: targetUnits > 0 ? Number(((doneUnits / targetUnits) * 100).toFixed(1)) : 0,
        active_plans: activePlans,
      },
      body_metrics: {
        weight_lb: patient.weight_lb,
        height_cm: patient.height_cm,
        oxygen_pct: patient.oxygen_pct,
      },
      recent_records: recentRecords,
    });
  } catch (err) {
    return next(err);
  }
});

const RECORD_TYPES = [
  'blood_glucose',
  'insulin_dosage',
  'meal',
  'exercise',
  'symptoms',
  'notes',
  'oxygen',
  'heart_rate',
  'weight',
] as const;

const createRecordSchema = z.object({
  record_type: z.enum(RECORD_TYPES),
  value: z.number().optional(),
  unit: z.string().optional(),
  timestamp: z.string().datetime().optional(),
  notes: z.string().optional(),
  meta: z.record(z.any()).optional(),
});

/**
 * POST /patients/{patient_id}/records
 * Page 1 — "+" button — add a new health record of any supported type.
 */
patientsRouter.post(
  '/:patientId/records',
  validateBody(createRecordSchema),
  (req, res, next) => {
    try {
      const patient = assertPatientAccess(req, req.params.patientId) as { id: string };
      const user = assertUser(req);
      const body = req.body as z.infer<typeof createRecordSchema>;

      if (body.record_type !== 'notes' && body.record_type !== 'symptoms' && body.value == null) {
        throw badRequest(`"value" is required for record_type "${body.record_type}"`);
      }

      const recordId = id('rec');
      const recordedAt = body.timestamp ?? nowIso();

      getDb()
        .prepare(
          `INSERT INTO health_records
           (id, patient_id, record_type, value, unit, meta_json, notes, recorded_at, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          recordId,
          patient.id,
          body.record_type,
          body.value ?? null,
          body.unit ?? null,
          JSON.stringify(body.meta ?? {}),
          body.notes ?? null,
          recordedAt,
          user.id,
        );

      const row = getDb().prepare('SELECT * FROM health_records WHERE id = ?').get(recordId);
      return created(res, row);
    } catch (err) {
      return next(err);
    }
  },
);

/** GET /patients/{patient_id}/records — list/filter records (used by history views) */
patientsRouter.get('/:patientId/records', (req, res, next) => {
  try {
    const patient = assertPatientAccess(req, req.params.patientId) as { id: string };
    const { record_type, from, to, limit } = req.query as Record<string, string | undefined>;

    const clauses = ['patient_id = ?'];
    const params: unknown[] = [patient.id];

    if (record_type) {
      clauses.push('record_type = ?');
      params.push(record_type);
    }
    if (from) {
      clauses.push('datetime(recorded_at) >= datetime(?)');
      params.push(from);
    }
    if (to) {
      clauses.push('datetime(recorded_at) <= datetime(?)');
      params.push(to);
    }

    const rows = getDb()
      .prepare(
        `SELECT * FROM health_records WHERE ${clauses.join(' AND ')}
         ORDER BY recorded_at DESC LIMIT ?`,
      )
      .all(...params, Math.min(Number(limit) || 50, 200));

    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
});
