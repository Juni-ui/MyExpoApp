import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess, assertUser } from '../services/access.js';
import { forbidden, notFound } from '../utils/errors.js';
import { id, nowIso } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const callsRouter = Router();

callsRouter.use(requireAuth);

const startCallSchema = z.object({
  caller_id: z.string().min(1),
  patient_id: z.string().min(1),
  phone_number: z.string().min(3),
});

/**
 * POST /calls/start
 * Page 3 (Communication) — phone button triggers a real dial/VoIP session.
 * In production this would create a session with a telephony provider
 * (e.g. Twilio Voice) and return a dial URL / call SID for the client to join.
 */
callsRouter.post('/start', validateBody(startCallSchema), (req, res, next) => {
  try {
    const user = assertUser(req);
    const body = req.body as z.infer<typeof startCallSchema>;

    if (user.id !== body.caller_id) {
      throw forbidden('caller_id must match the authenticated user');
    }
    assertPatientAccess(req, body.patient_id);

    const callId = id('call');
    // Placeholder for a real telephony provider integration (Twilio/Vonage/etc).
    const dialUrl = `tel:${body.phone_number}`;

    getDb()
      .prepare(
        `INSERT INTO calls (id, caller_id, patient_id, phone_number, status, dial_url)
         VALUES (?, ?, ?, ?, 'initiated', ?)`,
      )
      .run(callId, body.caller_id, body.patient_id, body.phone_number, dialUrl);

    return created(res, {
      call_id: callId,
      status: 'initiated',
      dial_url: dialUrl,
      started_at: nowIso(),
    });
  } catch (err) {
    return next(err);
  }
});

/** POST /calls/{call_id}/end — hang up / mark call ended. */
callsRouter.post('/:callId/end', (req, res, next) => {
  try {
    const db = getDb();
    const call = db.prepare('SELECT * FROM calls WHERE id = ?').get(req.params.callId) as
      | { patient_id: string }
      | undefined;
    if (!call) throw notFound('Call');
    assertPatientAccess(req, call.patient_id);

    db.prepare(`UPDATE calls SET status = 'ended', ended_at = ? WHERE id = ?`).run(
      nowIso(),
      req.params.callId,
    );

    return ok(res, db.prepare('SELECT * FROM calls WHERE id = ?').get(req.params.callId));
  } catch (err) {
    return next(err);
  }
});
