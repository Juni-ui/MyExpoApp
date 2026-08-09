import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';

import { config } from '../config.js';
import { getDb } from '../db/index.js';
import { signAccessToken } from '../middleware/auth.js';
import { badRequest, conflict, unauthorized } from '../utils/errors.js';
import { id, nowIso } from '../utils/helpers.js';

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role?: string;
}) {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(input.email);
  if (existing) throw conflict('Email already registered');

  const userId = id('usr');
  const passwordHash = await bcrypt.hash(input.password, 10);
  db.prepare(
    `INSERT INTO users (id, email, phone, name, password_hash, role)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    userId,
    input.email.toLowerCase(),
    input.phone ?? null,
    input.name,
    passwordHash,
    input.role ?? 'parent',
  );

  return issueTokens(userId);
}

export async function loginUser(email: string, password: string) {
  const db = getDb();
  const user = db
    .prepare('SELECT id, email, name, role, password_hash FROM users WHERE email = ?')
    .get(email.toLowerCase()) as
    | { id: string; email: string; name: string; role: string; password_hash: string }
    | undefined;

  if (!user) throw unauthorized('Invalid email or password');
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw unauthorized('Invalid email or password');

  return issueTokens(user.id);
}

function issueTokens(userId: string) {
  const db = getDb();
  const user = db
    .prepare('SELECT id, email, name, role, phone, avatar_url, location FROM users WHERE id = ?')
    .get(userId) as {
    id: string;
    email: string;
    name: string;
    role: string;
    phone: string | null;
    avatar_url: string | null;
    location: string | null;
  };

  const accessToken = signAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  const refreshToken = id('rt');
  const expires = new Date();
  expires.setDate(expires.getDate() + config.refreshExpiresDays);

  db.prepare(
    `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
     VALUES (?, ?, ?, ?)`,
  ).run(id('rth'), user.id, hashToken(refreshToken), expires.toISOString());

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: 'Bearer',
    expires_in: config.jwtExpiresIn,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      avatar_url: user.avatar_url,
      location: user.location,
    },
  };
}

export function refreshAccessToken(refreshToken: string) {
  if (!refreshToken) throw badRequest('refresh_token is required');
  const db = getDb();
  const row = db
    .prepare(
      `SELECT rt.*, u.email, u.name, u.role
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = ?`,
    )
    .get(hashToken(refreshToken)) as
    | {
        id: string;
        user_id: string;
        expires_at: string;
        email: string;
        name: string;
        role: string;
      }
    | undefined;

  if (!row) throw unauthorized('Invalid refresh token');
  if (new Date(row.expires_at) < new Date()) {
    db.prepare('DELETE FROM refresh_tokens WHERE id = ?').run(row.id);
    throw unauthorized('Refresh token expired');
  }

  const accessToken = signAccessToken({
    id: row.user_id,
    email: row.email,
    role: row.role,
    name: row.name,
  });

  return {
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: config.jwtExpiresIn,
  };
}

export async function updateUser(
  userId: string,
  patch: {
    name?: string;
    email?: string;
    phone?: string;
    avatar_url?: string;
    location?: string;
    password?: string;
  },
) {
  const db = getDb();
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
    | Record<string, unknown>
    | undefined;
  if (!current) throw unauthorized('User not found');

  if (patch.email && patch.email !== current.email) {
    const clash = db.prepare('SELECT id FROM users WHERE email = ?').get(patch.email.toLowerCase());
    if (clash) throw conflict('Email already in use');
  }

  const passwordHash = patch.password
    ? await bcrypt.hash(patch.password, 10)
    : (current.password_hash as string);

  db.prepare(
    `UPDATE users
     SET name = ?, email = ?, phone = ?, avatar_url = ?, location = ?, password_hash = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    patch.name ?? current.name,
    (patch.email ?? (current.email as string)).toLowerCase(),
    patch.phone ?? current.phone,
    patch.avatar_url ?? current.avatar_url,
    patch.location ?? current.location,
    passwordHash,
    nowIso(),
    userId,
  );

  return db
    .prepare(
      `SELECT id, email, phone, name, avatar_url, role, location, created_at, updated_at
       FROM users WHERE id = ?`,
    )
    .get(userId);
}
