# MyExpoApp Backend

Node/Express + SQLite backend for the diabetes management app. Designed
around the product's actual domain (patients, insulin plans, meal plans,
tasks, devices, calls, notifications) rather than generic CRUD.

## Stack

- **Express 4** — HTTP routing, JSON body parsing
- **better-sqlite3** — synchronous, zero-config embedded SQL database
  (swap for Postgres in production by replacing `src/db/index.ts` and the
  raw SQL in `src/routes/*.ts` — the schema in `src/db/schema.sql` is
  vanilla ANSI-ish SQL and ports cleanly)
- **zod** — request validation
- **jsonwebtoken** + **bcryptjs** — auth
- **swagger-ui-express** + `docs/openapi.yaml` — interactive API docs

## Getting started

```bash
npm install
npm run seed     # creates data/app.db with demo patient "Elsa"
npm run dev      # http://localhost:3030, docs at /docs
```

Demo login: `sandra@example.com` / `Password123!` (role: parent, bound to
patient `pat_elsa`). A teacher account also exists:
`livia@example.com` / `Password123!`.

Reset the database at any time with `npm run db:reset`.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3030` | HTTP port |
| `JWT_SECRET` | dev placeholder | **Must** be overridden in production |
| `JWT_EXPIRES_IN` | `7d` | Access token lifetime |
| `REFRESH_EXPIRES_DAYS` | `30` | Refresh token lifetime |
| `DB_PATH` | `backend/data/app.db` | SQLite file location |
| `CORS_ORIGIN` | `*` | Restrict in production |

## Project layout

```
src/
  config.ts              env-driven config
  app.ts                 express app wiring (routers, error handler, docs)
  index.ts                boot entrypoint
  db/
    schema.sql            full relational schema (see below)
    index.ts               connection + migration-on-boot
    seed.ts                 demo data matching the Figma mock content
  middleware/
    auth.ts                JWT verification, req.user injection
    errorHandler.ts         AppError -> HTTP envelope, zod validation
  services/
    authService.ts          register/login/refresh/update-user
    access.ts                patient-caregiver authorization + overdue-task sweep
  routes/                   one file per resource (see docs/openapi.yaml)
  utils/                    errors, response envelope, id/date helpers
```

## Data model

See `src/db/schema.sql` for the authoritative schema. Highlights:

- `patients` is decoupled from `users` — a patient may or may not have
  their own login (`user_id` nullable), and is linked to caregivers via
  `patient_caregivers` (many-to-many, with a `relationship` and
  `can_edit_rules` flag so parents and teachers get different permissions
  on the same child).
- `health_records` is one polymorphic table for every "+" button entry
  type (glucose, insulin, meal, exercise, symptoms, notes, vitals) instead
  of five separate tables — `record_type` + `meta_json` keep it
  extensible without migrations for every new field.
- `tasks` carries `status` (`in_progress` / `completed` / `overdue` /
  `cancelled`) and is swept by `markOverdueTasks()` on every `GET /tasks`
  call, so the "All Due" tab is always accurate without a cron job.
- `insulin_plans`, `meal_plans`, `activities`, `patient_schedules`, and
  `devices` map 1:1 to the six Settings sub-pages.
- `calls` and `notifications` persist an audit trail of every
  communication action, independent of whether the underlying
  telephony/SMS/email provider succeeded.

## Authentication

JWT bearer tokens (`Authorization: Bearer <token>`). Access tokens embed
`sub` (user id), `email`, `role`, `name` and are verified against the
`users` table on every request (so a deleted user's token stops working
immediately). Refresh tokens are opaque random strings, stored hashed
(SHA-256) in `refresh_tokens`, and exchanged via `POST /auth/refresh`.

Passwords are hashed with bcrypt (cost 10) — never stored or returned in
plaintext.

## Error handling

All errors funnel through `middleware/errorHandler.ts` into one envelope:

```json
{ "code": 404, "error": "NOT_FOUND", "message": "Patient not found", "details": null }
```

- `AppError` subclasses (`badRequest`, `unauthorized`, `forbidden`,
  `notFound`, `conflict` in `utils/errors.ts`) cover expected business
  errors with the right HTTP status.
- `zod` validation failures are caught automatically and return `400` with
  a `details.fieldErrors` breakdown.
- Anything unexpected is logged server-side and returns a generic `500`
  (never leaks stack traces to the client).

## API docs

Full OpenAPI 3.0 spec: [`../docs/openapi.yaml`](../docs/openapi.yaml).
Served live at `GET /docs` (Swagger UI) and `GET /openapi.json` whenever
the server is running.
