# MyExpoApp · Diabetes Management API

> This document has been superseded by a real, running backend. The full
> interactive spec (Swagger UI) is served by the backend itself — see
> [`docs/openapi.yaml`](./openapi.yaml) for the machine-readable source of
> truth. This file gives a product-oriented overview: which UI button maps
> to which endpoint, and why.

## Running it

```bash
cd backend
npm install
npm run seed      # creates backend/data/app.db with demo data
npm run dev       # http://localhost:3030
```

- Swagger UI: `http://localhost:3030/docs`
- Raw OpenAPI JSON: `http://localhost:3030/openapi.json`
- Demo login: `sandra@example.com` / `Password123!` (patient: `pat_elsa`)

Point the Expo app at a different backend host with:

```bash
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:3030 npm start
```

See [`backend/README.md`](../backend/README.md) for architecture, schema, and
auth details.

---

## Page → Button → API map

### Page 1 · Patient Overview (`HealthBodyScreen`)

| UI element | Action | Endpoint |
| --- | --- | --- |
| Avatar/name + arrow | Open patient detail | `GET /patients/{patient_id}` |
| "+" button | Add a health record | `POST /patients/{patient_id}/records` |

`GET /patients/{patient_id}` aggregates: base info, diabetes type, age,
glucose summary (current + 24h stats), insulin plan progress, body metrics,
and the 10 most recent records — one call instead of five.

`POST /patients/{patient_id}/records` accepts a single `record_type` enum
(`blood_glucose`, `insulin_dosage`, `meal`, `exercise`, `symptoms`, `notes`,
plus vitals `oxygen` / `heart_rate` / `weight`) so the "+" button's record
picker maps 1:1 to one endpoint instead of one-per-type.

### Page 2 · Patient Data / Schedule (`ActivityScreen`)

| UI element | Action | Endpoint |
| --- | --- | --- |
| Date in week strip | Open full Calendar page | `GET /calendar/{patient_id}?date=YYYY-MM-DD` |
| "In Progress" tab | Filter tasks | `GET /tasks?patient_id=...&status=in_progress` |
| "Completed" tab | Filter tasks | `GET /tasks?patient_id=...&status=completed` |
| "All Due" tab | All tasks (any status) | `GET /tasks?patient_id=...&status=all` |
| Tapping a task row | Toggle complete | `PATCH /tasks/{task_id}` |

Tasks auto-transition `in_progress → overdue` server-side whenever
`due_date` has passed (see `markOverdueTasks` in
`backend/src/services/access.ts`), so "All Due" always reflects reality
without a client-side cron.

### Page 3 · Communication / Reminder (`TimelineScreen`)

| UI element | Action | Endpoint |
| --- | --- | --- |
| Contact list | Load caregivers/teachers bound to the patient | `GET /contacts?patient_id=...` |
| Phone button (banner + per-contact) | Start a real call session | `POST /calls/start` |
| Reminder button (per-contact) | Send SMS/app/email reminder | `POST /notifications/send` |

`POST /calls/start` is a provider-agnostic placeholder: it persists a
`calls` row and returns a `dial_url` (currently a `tel:` URI). Swap
`dial_url` generation in `backend/src/routes/calls.ts` for a real Twilio
Voice / Vonage session when a telephony vendor is chosen.

`POST /notifications/send` immediately dispatches (stubbed —
`dispatchNotification()` in `backend/src/routes/notifications.ts`) unless
`scheduled_time` is in the future, in which case it's queued with
`status: "scheduled"`.

### Page 4 · Settings (`ProfileScreen`)

The Profile screen doubles as the Settings landing page. Metrics chips and
the menu list are both driven by one aggregate call:

```
GET /users/{user_id}/settings-home
```

| Settings section | List | Mutate |
| --- | --- | --- |
| Account Settings | `GET /users/{id}` | `PUT /users/{id}` |
| Insulin Plan | `GET /insulin-plans/{patient_id}` | `POST /insulin-plans`, `PUT /insulin-plans/{id}`, `DELETE /insulin-plans/{id}` |
| Physical Activity | `GET /activity/{patient_id}` | `POST /activity` |
| Meal Plan | `GET /meal-plans/{patient_id}` | `POST /meal-plans` |
| Time Settings | `GET /schedule/{patient_id}` | `PUT /schedule/{patient_id}` |
| Equipment | `GET /devices/{patient_id}` | `POST /devices/connect`, `POST /devices/{id}/sync`, `DELETE /devices/{id}` |

Each section above is implemented as its own modal in
`src/components/modals/` (`AccountSettingsModal`, `InsulinPlanModal`,
`ActivityPlanModal`, `MealPlanModal`, `TimeSettingsModal`,
`EquipmentModal`), wired from the Settings menu's `id` field so adding a
new section only means adding one more `id → Modal` mapping.

---

## Auth

Every endpoint above (except `/auth/*`) requires:

```
Authorization: Bearer <access_token>
```

Access tokens are short-lived JWTs (`expires_in`, default 7d for this demo —
tighten for production); `refresh_token` is a long-lived opaque token
exchanged via `POST /auth/refresh`. Passwords are hashed with bcrypt
(cost factor 10); never stored or logged in plaintext.

Patient-scoped endpoints (`/patients/:id`, `/insulin-plans/:patientId`,
etc.) enforce access via `assertPatientAccess()` — a caregiver must have a
row in `patient_caregivers`, or the endpoint returns `403 FORBIDDEN`. This
is what lets both a parent and a teacher be bound to the same child with
different edit permissions (`can_edit_rules`).

## Frontend usage example

```ts
import { authApi, patientsApi, ApiError } from './src/api';

const { access_token, user } = await authApi.login('sandra@example.com', 'Password123!');
// access_token is cached automatically inside src/api/client.ts

try {
  const detail = await patientsApi.getPatientDetail('pat_elsa');
  console.log(detail.glucose_summary.current);
} catch (err) {
  if (err instanceof ApiError) {
    console.error(err.status, err.code, err.message);
  }
}
```

See `src/hooks/useAuthSession.ts` for how the demo screens bootstrap a
session without a dedicated login screen, and `src/api/endpoints/*.ts` for
every typed call available (one file per page/domain, mirroring the table
above).
