import { Router } from 'express';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { assertPatientAccess } from '../services/access.js';
import { badRequest } from '../utils/errors.js';
import { ok } from '../utils/response.js';

export const contactsRouter = Router();

contactsRouter.use(requireAuth);

/**
 * GET /contacts?patient_id=...
 * Page 3 (Communication) — list of contacts (caregivers/teachers/doctors)
 * bound to a patient, each with a phone button (→ POST /calls/start) and a
 * reminder button (→ POST /notifications/send).
 */
contactsRouter.get('/', (req, res, next) => {
  try {
    const patientId = req.query.patient_id as string | undefined;
    if (!patientId) throw badRequest('patient_id query param is required');
    assertPatientAccess(req, patientId);

    const rows = getDb()
      .prepare(
        `SELECT u.id AS user_id, u.name, u.phone, u.avatar_url, u.role, pc.relationship
         FROM patient_caregivers pc
         JOIN users u ON u.id = pc.user_id
         WHERE pc.patient_id = ?
         ORDER BY pc.relationship ASC`,
      )
      .all(patientId);

    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
});
