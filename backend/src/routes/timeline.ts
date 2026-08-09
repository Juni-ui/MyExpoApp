import { Router } from 'express';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { assertPatientAccess } from '../services/access.js';
import { badRequest } from '../utils/errors.js';
import { ok } from '../utils/response.js';

export const timelineRouter = Router();

timelineRouter.use(requireAuth);

/** GET /schedule/timeline?patient_id=... — Schedule tab's journal/timeline feed. */
timelineRouter.get('/', (req, res, next) => {
  try {
    const patientId = req.query.patient_id as string | undefined;
    if (!patientId) throw badRequest('patient_id query param is required');
    assertPatientAccess(req, patientId);

    const entries = getDb()
      .prepare(
        `SELECT id, title, body, active, occurred_on
         FROM timeline_entries WHERE patient_id = ?
         ORDER BY occurred_on DESC`,
      )
      .all(patientId);

    return ok(res, { entries });
  } catch (err) {
    return next(err);
  }
});
