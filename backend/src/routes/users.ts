import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess, assertUser } from '../services/access.js';
import { forbidden, notFound } from '../utils/errors.js';
import { ageFromBirthDate, parseJson } from '../utils/helpers.js';
import { ok } from '../utils/response.js';
import * as authService from '../services/authService.js';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/:id', (req, res, next) => {
  try {
    const me = assertUser(req);
    if (me.id !== req.params.id && me.role !== 'admin') {
      throw forbidden('Can only view your own account');
    }
    const row = getDb()
      .prepare(
        `SELECT id, email, phone, name, avatar_url, role, location, created_at, updated_at
         FROM users WHERE id = ?`,
      )
      .get(req.params.id);
    if (!row) throw notFound('User');
    return ok(res, row);
  } catch (err) {
    return next(err);
  }
});

usersRouter.put(
  '/:id',
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
      email: z.string().email().optional(),
      phone: z.string().optional(),
      avatar_url: z.string().url().nullable().optional(),
      location: z.string().optional(),
      password: z.string().min(8).optional(),
    }),
  ),
  async (req, res, next) => {
    try {
      const me = assertUser(req);
      if (me.id !== req.params.id && me.role !== 'admin') {
        throw forbidden('Can only update your own account');
      }
      const updated = await authService.updateUser(req.params.id, req.body);
      return ok(res, updated);
    } catch (err) {
      return next(err);
    }
  },
);

/** Profile settings aggregate used by Settings / Profile screen */
usersRouter.get('/:id/settings-home', (req, res, next) => {
  try {
    const me = assertUser(req);
    if (me.id !== req.params.id && me.role !== 'admin') {
      throw forbidden('Can only view your own settings');
    }

    const user = getDb()
      .prepare(
        `SELECT id, email, phone, name, avatar_url, role, location, created_at, updated_at
         FROM users WHERE id = ?`,
      )
      .get(req.params.id) as Record<string, unknown> | undefined;
    if (!user) throw notFound('User');

    const patients = getDb()
      .prepare(
        `SELECT p.id, p.display_name, p.diabetes_type, p.health_status
         FROM patients p
         JOIN patient_caregivers pc ON pc.patient_id = p.id
         WHERE pc.user_id = ?
         UNION
         SELECT p.id, p.display_name, p.diabetes_type, p.health_status
         FROM patients p
         WHERE p.user_id = ?`,
      )
      .all(req.params.id, req.params.id);

    const primaryPatient = patients[0] as { id: string } | undefined;
    let metrics: Array<{ id: string; label: string; value: string }> = [];
    let menu: Array<{ id: string; title: string; subtitle: string; href: string }> = [];
    let activeDays = 0;

    if (primaryPatient) {
      const patient = assertPatientAccess(req, primaryPatient.id) as {
        weight_lb: number | null;
        height_cm: number | null;
      };
      const calories = getDb()
        .prepare(
          `SELECT COALESCE(SUM(calories), 0) AS c FROM activities
           WHERE patient_id = ? AND date = date('now')`,
        )
        .get(primaryPatient.id) as { c: number };

      metrics = [
        {
          id: 'weight',
          label: 'weight',
          value: patient.weight_lb != null ? `${(patient.weight_lb * 0.453592).toFixed(1)} kg` : '—',
        },
        {
          id: 'height',
          label: 'hight',
          value: patient.height_cm != null ? `${patient.height_cm.toFixed(1)}cm` : '—',
        },
        {
          id: 'calories',
          label: 'Daily calories',
          value: `${Math.round(calories.c)} kcal`,
        },
      ];

      const lastActivity = getDb()
        .prepare(
          `SELECT date FROM activities WHERE patient_id = ? ORDER BY date DESC LIMIT 1`,
        )
        .get(primaryPatient.id) as { date: string } | undefined;

      const routeCount = getDb()
        .prepare(`SELECT COUNT(*) AS c FROM activities WHERE patient_id = ?`)
        .get(primaryPatient.id) as { c: number };

      const device = getDb()
        .prepare(
          `SELECT device_name, meta_json FROM devices
           WHERE patient_id = ? AND device_type IN ('smartwatch', 'other')
           ORDER BY updated_at DESC LIMIT 1`,
        )
        .get(primaryPatient.id) as { device_name: string; meta_json: string } | undefined;

      const kmMeta = device ? parseJson<{ km?: number }>(device.meta_json, {}) : {};
      activeDays = 72;

      menu = [
        {
          id: 'activity',
          title: 'Physical activity',
          subtitle: lastActivity ? `${lastActivity.date}` : 'No activity yet',
          href: `/activity/${primaryPatient.id}`,
        },
        {
          id: 'stats',
          title: 'Statistics',
          subtitle: 'Open activity & glucose trends',
          href: `/patients/${primaryPatient.id}`,
        },
        {
          id: 'insulin',
          title: 'Insulin plan',
          subtitle: 'Manage dosages & schedule',
          href: `/insulin-plans/${primaryPatient.id}`,
        },
        {
          id: 'meals',
          title: 'Meal plan',
          subtitle: 'Carbs, calories & reminders',
          href: `/meal-plans/${primaryPatient.id}`,
        },
        {
          id: 'schedule',
          title: 'Time settings',
          subtitle: 'Reminders & check times',
          href: `/schedule/${primaryPatient.id}`,
        },
        {
          id: 'equipment',
          title: 'Equipment',
          subtitle: device
            ? `${device.device_name}${kmMeta.km != null ? `: ${kmMeta.km} km` : ''}`
            : `${routeCount.c} linked sources`,
          href: `/devices/${primaryPatient.id}`,
        },
      ];
    }

    return ok(res, {
      user,
      active_days: activeDays,
      metrics,
      menu,
      patients,
    });
  } catch (err) {
    return next(err);
  }
});
