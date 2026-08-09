import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertUser } from '../services/access.js';
import { id, nowIso } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

const sendNotificationSchema = z.object({
  receiver_id: z.string().min(1),
  type: z.enum(['sms', 'app', 'email', 'push']),
  message: z.string().min(1),
  scheduled_time: z.string().datetime().optional(),
  patient_id: z.string().optional(),
});

/**
 * POST /notifications/send
 * Page 3 (Communication) — per-contact reminder button.
 * Supports SMS / app notification / email; if scheduled_time is in the
 * future the notification is queued, otherwise it is dispatched immediately
 * (dispatch is stubbed — swap dispatchNotification() for a real provider).
 */
notificationsRouter.post('/send', validateBody(sendNotificationSchema), (req, res, next) => {
  try {
    const user = assertUser(req);
    const body = req.body as z.infer<typeof sendNotificationSchema>;

    const notificationId = id('ntf');
    const isFuture = body.scheduled_time && new Date(body.scheduled_time) > new Date();
    const status = isFuture ? 'scheduled' : 'sent';
    const sentAt = isFuture ? null : nowIso();

    getDb()
      .prepare(
        `INSERT INTO notifications
         (id, receiver_id, patient_id, type, message, scheduled_time, status, sent_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        notificationId,
        body.receiver_id,
        body.patient_id ?? null,
        body.type,
        body.message,
        body.scheduled_time ?? null,
        status,
        sentAt,
        user.id,
      );

    if (!isFuture) {
      dispatchNotification(body.type, body.receiver_id, body.message);
    }

    return created(res, getDb().prepare('SELECT * FROM notifications WHERE id = ?').get(notificationId));
  } catch (err) {
    return next(err);
  }
});

/** GET /notifications?receiver_id=... — inbox for the reminder/communication page. */
notificationsRouter.get('/', (req, res, next) => {
  try {
    const receiverId = (req.query.receiver_id as string | undefined) ?? assertUser(req).id;
    const rows = getDb()
      .prepare(
        `SELECT * FROM notifications WHERE receiver_id = ? ORDER BY created_at DESC LIMIT 100`,
      )
      .all(receiverId);
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
});

function dispatchNotification(type: string, receiverId: string, message: string) {
  // Integration point: plug in Twilio (sms), APNs/FCM (push/app), or SES/SendGrid (email).
  console.log(`[notify:${type}] -> ${receiverId}: ${message}`);
}
