import bcrypt from 'bcryptjs';

import { getDb, closeDb } from './index.js';
import { id } from '../utils/helpers.js';

async function seed() {
  const db = getDb();

  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number };
  if (userCount.c > 0) {
    console.log('Database already seeded — skip');
    closeDb();
    return;
  }

  const parentId = 'usr_sandra';
  const patientUserId = 'usr_elsa';
  const teacherId = 'usr_livia';
  const patientId = 'pat_elsa';

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const insertUser = db.prepare(
    `INSERT INTO users (id, email, phone, name, avatar_url, password_hash, role, location)
     VALUES (@id, @email, @phone, @name, @avatar_url, @password_hash, @role, @location)`,
  );

  insertUser.run({
    id: parentId,
    email: 'sandra@example.com',
    phone: '+4512345678',
    name: 'Sandra Glam',
    avatar_url: null,
    password_hash: passwordHash,
    role: 'parent',
    location: 'Denmark, Copenhagen',
  });

  insertUser.run({
    id: patientUserId,
    email: 'elsa@example.com',
    phone: '+4598765432',
    name: 'Elsa',
    avatar_url: null,
    password_hash: passwordHash,
    role: 'patient',
    location: 'Denmark, Copenhagen',
  });

  insertUser.run({
    id: teacherId,
    email: 'livia@example.com',
    phone: '+4511112222',
    name: 'Livia',
    avatar_url: null,
    password_hash: passwordHash,
    role: 'teacher',
    location: 'Denmark, Copenhagen',
  });

  db.prepare(
    `INSERT INTO patients (
      id, user_id, display_name, diabetes_type, birth_date,
      weight_lb, height_cm, oxygen_pct, health_status,
      target_glucose_min, target_glucose_max, glucose_unit
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    patientId,
    patientUserId,
    'Elsa',
    'T1DM',
    '2016-03-12',
    141.2,
    150.0,
    99,
    'attention',
    70,
    180,
    'mg/dL',
  );

  db.prepare(
    `INSERT INTO patient_caregivers (patient_id, user_id, relationship, can_edit_rules)
     VALUES (?, ?, ?, ?), (?, ?, ?, ?)`,
  ).run(patientId, parentId, 'parent', 1, patientId, teacherId, 'teacher', 0);

  const insertRecord = db.prepare(
    `INSERT INTO health_records
     (id, patient_id, record_type, value, unit, meta_json, notes, recorded_at, created_by)
     VALUES (@id, @patient_id, @record_type, @value, @unit, @meta_json, @notes, @recorded_at, @created_by)`,
  );

  insertRecord.run({
    id: id('rec'),
    patient_id: patientId,
    record_type: 'blood_glucose',
    value: 184,
    unit: 'mg/dL',
    meta_json: JSON.stringify({ source: 'cgm' }),
    notes: null,
    recorded_at: '2026-07-18T15:25:00.000Z',
    created_by: parentId,
  });

  insertRecord.run({
    id: id('rec'),
    patient_id: patientId,
    record_type: 'heart_rate',
    value: 79,
    unit: 'bpm',
    meta_json: JSON.stringify({
      sparkline: [20, 35, 28, 42, 30, 45, 38, 25, 40, 32, 48, 36],
    }),
    notes: null,
    recorded_at: '2026-07-18T15:20:00.000Z',
    created_by: patientUserId,
  });

  insertRecord.run({
    id: id('rec'),
    patient_id: patientId,
    record_type: 'insulin_dosage',
    value: 4,
    unit: 'U',
    meta_json: JSON.stringify({ meal_slot: 'lunch' }),
    notes: 'Pre-lunch bolus',
    recorded_at: '2026-07-18T12:05:00.000Z',
    created_by: patientUserId,
  });

  const insertTask = db.prepare(
    `INSERT INTO tasks
     (id, patient_id, title, description, due_date, status, reminder_time, category, progress_pct, created_by)
     VALUES (@id, @patient_id, @title, @description, @due_date, @status, @reminder_time, @category, @progress_pct, @created_by)`,
  );

  insertTask.run({
    id: 'tsk_injection',
    patient_id: patientId,
    title: 'Injection',
    description: 'Complete scheduled insulin injection',
    due_date: '2026-07-18T18:00:00.000Z',
    status: 'in_progress',
    reminder_time: '2026-07-18T17:45:00.000Z',
    category: 'Health',
    progress_pct: 57,
    created_by: parentId,
  });

  insertTask.run({
    id: 'tsk_walk',
    patient_id: patientId,
    title: 'Go For A Walk',
    description: 'Light walk after dinner',
    due_date: '2026-07-18T19:30:00.000Z',
    status: 'in_progress',
    reminder_time: '2026-07-18T19:00:00.000Z',
    category: 'Exercise',
    progress_pct: 35,
    created_by: parentId,
  });

  insertTask.run({
    id: 'tsk_glucose_am',
    patient_id: patientId,
    title: 'Morning glucose check',
    description: 'Fingerstick / CGM confirmation',
    due_date: '2026-07-17T08:00:00.000Z',
    status: 'completed',
    reminder_time: '2026-07-17T07:45:00.000Z',
    category: 'Health',
    progress_pct: 100,
    created_by: parentId,
  });

  db.prepare(
    `INSERT INTO appointments (id, patient_id, title, starts_at, ends_at, location, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id('apt'),
    patientId,
    'Endocrinology follow-up',
    '2026-07-20T10:00:00.000Z',
    '2026-07-20T10:30:00.000Z',
    'Copenhagen Clinic',
    'Bring CGM report',
  );

  db.prepare(
    `INSERT INTO reminders (id, patient_id, title, remind_at, channel, completed)
     VALUES (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?)`,
  ).run(
    id('rmd'),
    patientId,
    'Insulin before dinner',
    '2026-07-18T17:45:00.000Z',
    'app',
    0,
    id('rmd'),
    patientId,
    'Glucose check bedtime',
    '2026-07-18T21:00:00.000Z',
    'sms',
    0,
  );

  db.prepare(
    `INSERT INTO insulin_plans
     (id, patient_id, insulin_type, dosage, unit, frequency, time_schedule,
      target_glucose_min, target_glucose_max, meal_slot, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?),
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id('ins'),
    patientId,
    'Rapid-acting (NovoRapid)',
    3.0,
    'U',
    'with meals',
    '07:30,12:00,18:30',
    70,
    180,
    'breakfast',
    1,
    id('ins'),
    patientId,
    'Long-acting (Lantus)',
    8.0,
    'U',
    'daily',
    '21:00',
    70,
    180,
    'basal',
    1,
  );

  db.prepare(
    `INSERT INTO activities
     (id, patient_id, activity_type, duration_minutes, date, calories, heart_rate, frequency, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id('act'), patientId, 'walk', 30, '2026-07-16', 120, 95, 'daily', 'Evening walk');

  db.prepare(
    `INSERT INTO meal_plans
     (id, patient_id, meal_type, carbs_g, calories, sugar_g, reminder_time, date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id('meal'),
    patientId,
    'breakfast',
    45,
    380,
    8,
    '07:30',
    '2026-07-18',
    'Oatmeal + fruit',
    id('meal'),
    patientId,
    'lunch',
    55,
    520,
    10,
    '12:00',
    '2026-07-18',
    'School lunch',
  );

  db.prepare(
    `INSERT INTO patient_schedules
     (patient_id, reminder_times_json, medication_times_json, meal_times_json, glucose_check_times_json, quiet_hours_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    patientId,
    JSON.stringify(['07:45', '17:45', '21:00']),
    JSON.stringify(['07:30', '12:00', '18:30', '21:00']),
    JSON.stringify(['07:30', '12:00', '18:30']),
    JSON.stringify(['07:00', '12:00', '15:25', '21:00']),
    JSON.stringify([{ start: '22:00', end: '06:30' }]),
  );

  db.prepare(
    `INSERT INTO devices
     (id, patient_id, device_type, device_name, connection_status, last_sync_time, data_source)
     VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id('dev'),
    patientId,
    'cgm',
    'Dexcom G7',
    'connected',
    '2026-07-18T15:25:00.000Z',
    'dexcom',
    id('dev'),
    patientId,
    'smartwatch',
    'Kids Watch Pro',
    'connected',
    '2026-07-18T15:20:00.000Z',
    'ble',
  );

  const insertTimeline = db.prepare(
    `INSERT INTO timeline_entries (id, patient_id, title, body, occurred_on, active)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  insertTimeline.run(
    'tl_today',
    patientId,
    '✨ Today',
    'Adjusting to new surroundings and seeking comfort in little things.',
    '2026-07-18',
    1,
  );
  insertTimeline.run(
    'tl_jul23',
    patientId,
    'July 23rd',
    'A busy workday with deadlines and small moments of progress.',
    '2026-07-23',
    0,
  );
  insertTimeline.run(
    'tl_jul22',
    patientId,
    'July 22nd',
    'Excitement and nerves for the new chapter ahead.',
    '2026-07-22',
    0,
  );

  console.log('Seed complete');
  console.log('Demo login: sandra@example.com / Password123!');
  console.log('Patient id:', patientId);
  closeDb();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
