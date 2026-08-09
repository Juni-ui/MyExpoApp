import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess } from '../services/access.js';
import { notFound } from '../utils/errors.js';
import { id, nowIso } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const devicesRouter = Router();

devicesRouter.use(requireAuth);

/** GET /devices/{patient_id} — Settings → Equipment: device list + connection status. */
devicesRouter.get('/:patientId', (req, res, next) => {
  try {
    assertPatientAccess(req, req.params.patientId);
    const rows = getDb()
      .prepare(`SELECT * FROM devices WHERE patient_id = ? ORDER BY created_at ASC`)
      .all(req.params.patientId);
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
});

const connectDeviceSchema = z.object({
  patient_id: z.string().min(1),
  device_type: z.enum(['cgm', 'insulin_pen', 'smartwatch', 'pump', 'glucometer', 'other']),
  device_name: z.string().min(1),
  data_source: z.string().optional(),
});

/** POST /devices/connect — Settings → Equipment → pair a new smart device. */
devicesRouter.post('/connect', validateBody(connectDeviceSchema), (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof connectDeviceSchema>;
    assertPatientAccess(req, body.patient_id);

    const deviceId = id('dev');
    // Placeholder: real implementation would start a BLE/vendor-API pairing flow here.
    getDb()
      .prepare(
        `INSERT INTO devices
         (id, patient_id, device_type, device_name, connection_status, last_sync_time, data_source)
         VALUES (?, ?, ?, ?, 'pairing', NULL, ?)`,
      )
      .run(deviceId, body.patient_id, body.device_type, body.device_name, body.data_source ?? null);

    return created(res, getDb().prepare('SELECT * FROM devices WHERE id = ?').get(deviceId));
  } catch (err) {
    return next(err);
  }
});

/** POST /devices/{device_id}/sync — Settings → Equipment → manual "sync data" action. */
devicesRouter.post('/:deviceId/sync', (req, res, next) => {
  try {
    const db = getDb();
    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.deviceId) as
      | { patient_id: string }
      | undefined;
    if (!device) throw notFound('Device');
    assertPatientAccess(req, device.patient_id);

    db.prepare(
      `UPDATE devices SET connection_status = 'connected', last_sync_time = ?, updated_at = ? WHERE id = ?`,
    ).run(nowIso(), nowIso(), req.params.deviceId);

    return ok(res, db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.deviceId));
  } catch (err) {
    return next(err);
  }
});

/** DELETE /devices/{device_id} — Settings → Equipment → unlink a device. */
devicesRouter.delete('/:deviceId', (req, res, next) => {
  try {
    const db = getDb();
    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.deviceId) as
      | { patient_id: string }
      | undefined;
    if (!device) throw notFound('Device');
    assertPatientAccess(req, device.patient_id);

    db.prepare('DELETE FROM devices WHERE id = ?').run(req.params.deviceId);
    return ok(res, { deleted: true, id: req.params.deviceId });
  } catch (err) {
    return next(err);
  }
});
