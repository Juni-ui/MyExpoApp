import { v4 as uuid } from 'uuid';

export function id(prefix?: string) {
  const value = uuid().replace(/-/g, '');
  return prefix ? `${prefix}_${value.slice(0, 16)}` : value;
}

export function nowIso() {
  return new Date().toISOString();
}

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function ageFromBirthDate(birthDate: string, at = new Date()): number {
  const birth = new Date(birthDate);
  let age = at.getFullYear() - birth.getFullYear();
  const m = at.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && at.getDate() < birth.getDate())) age -= 1;
  return age;
}
