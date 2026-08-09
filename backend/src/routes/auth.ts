import { Router } from 'express';
import { z } from 'zod';

import { validateBody } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import * as authService from '../services/authService.js';
import { assertUser } from '../services/access.js';
import { getDb } from '../db/index.js';
import { ok, created } from '../utils/response.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  validateBody(
    z.object({
      email: z.string().email(),
      password: z.string().min(8),
      name: z.string().min(1),
      phone: z.string().optional(),
      role: z.enum(['parent', 'teacher', 'patient', 'doctor']).optional(),
    }),
  ),
  async (req, res, next) => {
    try {
      const tokens = await authService.registerUser(req.body);
      return created(res, tokens);
    } catch (err) {
      return next(err);
    }
  },
);

authRouter.post(
  '/login',
  validateBody(
    z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }),
  ),
  async (req, res, next) => {
    try {
      const tokens = await authService.loginUser(req.body.email, req.body.password);
      return ok(res, tokens);
    } catch (err) {
      return next(err);
    }
  },
);

authRouter.post(
  '/refresh',
  validateBody(z.object({ refresh_token: z.string().min(1) })),
  (req, res, next) => {
    try {
      return ok(res, authService.refreshAccessToken(req.body.refresh_token));
    } catch (err) {
      return next(err);
    }
  },
);

authRouter.get('/me', requireAuth, (req, res, next) => {
  try {
    const user = assertUser(req);
    const row = getDb()
      .prepare(
        `SELECT id, email, phone, name, avatar_url, role, location, created_at, updated_at
         FROM users WHERE id = ?`,
      )
      .get(user.id);
    return ok(res, row);
  } catch (err) {
    return next(err);
  }
});
