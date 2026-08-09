import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';

import { config } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';
import { patientsRouter } from './routes/patients.js';
import { calendarRouter } from './routes/calendar.js';
import { tasksRouter } from './routes/tasks.js';
import { callsRouter } from './routes/calls.js';
import { notificationsRouter } from './routes/notifications.js';
import { contactsRouter } from './routes/contacts.js';
import { insulinPlansRouter } from './routes/insulinPlans.js';
import { activitiesRouter } from './routes/activities.js';
import { mealPlansRouter } from './routes/mealPlans.js';
import { scheduleRouter } from './routes/schedule.js';
import { devicesRouter } from './routes/devices.js';
import { timelineRouter } from './routes/timeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  const openapiPath = path.join(__dirname, '..', '..', 'docs', 'openapi.yaml');
  if (fs.existsSync(openapiPath)) {
    const openapiDoc = YAML.parse(fs.readFileSync(openapiPath, 'utf8'));
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc));
    app.get('/openapi.json', (_req, res) => res.json(openapiDoc));
  }

  app.use('/auth', authRouter);
  app.use('/users', usersRouter);
  app.use('/patients', patientsRouter);
  app.use('/calendar', calendarRouter);
  app.use('/tasks', tasksRouter);
  app.use('/calls', callsRouter);
  app.use('/notifications', notificationsRouter);
  app.use('/contacts', contactsRouter);
  app.use('/insulin-plans', insulinPlansRouter);
  app.use('/activity', activitiesRouter);
  app.use('/meal-plans', mealPlansRouter);
  app.use('/schedule/timeline', timelineRouter);
  app.use('/schedule', scheduleRouter);
  app.use('/devices', devicesRouter);

  app.use((_req, res) => {
    res.status(404).json({ code: 404, error: 'NOT_FOUND', message: 'Route not found' });
  });

  app.use(errorHandler);

  return app;
}
