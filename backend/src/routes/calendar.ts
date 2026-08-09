import { Router } from 'express';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { assertPatientAccess } from '../services/access.js';
import { ok } from '../utils/response.js';

export const calendarRouter = Router();

calendarRouter.use(requireAuth);

/**
 * GET /calendar/{patient_id}
 * Page 2 (Schedule) — tapping the date header opens the full Calendar page.
 * Returns daily records, appointments, reminders, and glucose measurements
 * for a given date (defaults to today), plus the surrounding week for the
 * date-switcher strip.
 */
calendarRouter.get('/:patientId', (req, res, next) => {
  try {
    const patient = assertPatientAccess(req, req.params.patientId) as { id: string };
    const date = (req.query.date as string | undefined) ?? new Date().toISOString().slice(0, 10);
    const db = getDb();

    const dailyRecords = db
      .prepare(
        `SELECT id, record_type, value, unit, notes, recorded_at
         FROM health_records
         WHERE patient_id = ? AND date(recorded_at) = date(?)
         ORDER BY recorded_at ASC`,
      )
      .all(patient.id, date);

    const glucoseMeasurements = db
      .prepare(
        `SELECT id, value, unit, recorded_at
         FROM health_records
         WHERE patient_id = ? AND record_type = 'blood_glucose' AND date(recorded_at) = date(?)
         ORDER BY recorded_at ASC`,
      )
      .all(patient.id, date);

    const appointments = db
      .prepare(
        `SELECT id, title, starts_at, ends_at, location, notes
         FROM appointments
         WHERE patient_id = ? AND date(starts_at) = date(?)
         ORDER BY starts_at ASC`,
      )
      .all(patient.id, date);

    const reminders = db
      .prepare(
        `SELECT id, title, remind_at, channel, completed
         FROM reminders
         WHERE patient_id = ? AND date(remind_at) = date(?)
         ORDER BY remind_at ASC`,
      )
      .all(patient.id, date);

    const week = db
      .prepare(
        `SELECT date(?, 'weekday 0', '-6 days', printf('+%d days', n)) AS day
         FROM (
           SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3
           UNION SELECT 4 UNION SELECT 5 UNION SELECT 6
         )`,
      )
      .all(date) as Array<{ day: string }>;

    return ok(res, {
      date,
      week: week.map((w) => w.day),
      daily_records: dailyRecords,
      glucose_measurements: glucoseMeasurements,
      appointments,
      reminders,
    });
  } catch (err) {
    return next(err);
  }
});
