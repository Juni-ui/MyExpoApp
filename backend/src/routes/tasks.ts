import { Router } from 'express';
import { z } from 'zod';

import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/errorHandler.js';
import { assertPatientAccess, assertUser, markOverdueTasks } from '../services/access.js';
import { badRequest, notFound } from '../utils/errors.js';
import { id, nowIso } from '../utils/helpers.js';
import { created, ok } from '../utils/response.js';

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

/**
 * GET /tasks?status=in_progress&patient_id=...
 * Page 2 (Schedule) — status filter tabs: In Progress / Completed / All Due.
 */
tasksRouter.get('/', (req, res, next) => {
  try {
    const { status, patient_id: patientId } = req.query as Record<string, string | undefined>;
    if (!patientId) throw badRequest('patient_id query param is required');

    assertPatientAccess(req, patientId);
    markOverdueTasks(patientId);

    const allowedStatus = ['in_progress', 'completed', 'all'];
    const normalizedStatus = status ?? 'all';
    if (!allowedStatus.includes(normalizedStatus)) {
      throw badRequest(`status must be one of: ${allowedStatus.join(', ')}`);
    }

    const clauses = ['patient_id = ?'];
    const params: unknown[] = [patientId];

    if (normalizedStatus === 'in_progress') {
      clauses.push("status = 'in_progress'");
    } else if (normalizedStatus === 'completed') {
      clauses.push("status = 'completed'");
    }
    // 'all' → "All Due" tab shows every task (in_progress, overdue, completed)

    const rows = getDb()
      .prepare(
        `SELECT id AS task_id, title, description, due_date, status, reminder_time,
                patient_id AS related_patient, category, progress_pct
         FROM tasks WHERE ${clauses.join(' AND ')}
         ORDER BY due_date ASC`,
      )
      .all(...params);

    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
});

const createTaskSchema = z.object({
  patient_id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  due_date: z.string().datetime(),
  reminder_time: z.string().datetime().optional(),
  category: z.string().optional(),
});

tasksRouter.post('/', validateBody(createTaskSchema), (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createTaskSchema>;
    assertPatientAccess(req, body.patient_id);
    const user = assertUser(req);

    const taskId = id('tsk');
    getDb()
      .prepare(
        `INSERT INTO tasks (id, patient_id, title, description, due_date, reminder_time, category, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        taskId,
        body.patient_id,
        body.title,
        body.description ?? null,
        body.due_date,
        body.reminder_time ?? null,
        body.category ?? null,
        user.id,
      );

    return created(res, getDb().prepare('SELECT * FROM tasks WHERE id = ?').get(taskId));
  } catch (err) {
    return next(err);
  }
});

const updateTaskSchema = z.object({
  status: z.enum(['in_progress', 'completed', 'overdue', 'cancelled']).optional(),
  progress_pct: z.number().min(0).max(100).optional(),
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  due_date: z.string().datetime().optional(),
  reminder_time: z.string().datetime().optional(),
});

/** PATCH /tasks/{task_id} — used to mark a task complete/in-progress from the UI. */
tasksRouter.patch('/:taskId', validateBody(updateTaskSchema), (req, res, next) => {
  try {
    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId) as
      | { patient_id: string }
      | undefined;
    if (!task) throw notFound('Task');
    assertPatientAccess(req, task.patient_id);

    const body = req.body as z.infer<typeof updateTaskSchema>;
    const current = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId) as Record<
      string,
      unknown
    >;

    db.prepare(
      `UPDATE tasks SET status = ?, progress_pct = ?, title = ?, description = ?, due_date = ?,
       reminder_time = ?, updated_at = ? WHERE id = ?`,
    ).run(
      body.status ?? current.status,
      body.progress_pct ?? current.progress_pct,
      body.title ?? current.title,
      body.description ?? current.description,
      body.due_date ?? current.due_date,
      body.reminder_time ?? current.reminder_time,
      nowIso(),
      req.params.taskId,
    );

    return ok(res, db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId));
  } catch (err) {
    return next(err);
  }
});
