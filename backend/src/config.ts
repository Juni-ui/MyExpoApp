import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT ?? 3030),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  refreshExpiresDays: Number(process.env.REFRESH_EXPIRES_DAYS ?? 30),
  dbPath: process.env.DB_PATH ?? path.join(__dirname, '../../data/app.db'),
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
} as const;
