import { useEffect, useRef, useState } from 'react';

import { authApi, setAccessToken } from '../api';
import type { User } from '../api';

/**
 * Demo auth bootstrap: the app has no login screen yet, so we sign in with
 * the seeded demo account once on mount and expose the session to screens.
 * Swap this for a real login flow when the Auth screens are built.
 */
const DEMO_EMAIL = 'sandra@example.com';
const DEMO_PASSWORD = 'Password123!';
const DEMO_PATIENT_ID = 'pat_elsa';

type SessionState = {
  ready: boolean;
  user: User | null;
  patientId: string;
  error: string | null;
};

let cachedSession: SessionState | null = null;
const listeners = new Set<(s: SessionState) => void>();

function setCached(next: SessionState) {
  cachedSession = next;
  listeners.forEach((listener) => listener(next));
}

async function bootstrap() {
  try {
    const tokens = await authApi.login(DEMO_EMAIL, DEMO_PASSWORD);
    setAccessToken(tokens.access_token);
    setCached({ ready: true, user: tokens.user, patientId: DEMO_PATIENT_ID, error: null });
  } catch (err) {
    setCached({
      ready: true,
      user: null,
      patientId: DEMO_PATIENT_ID,
      error: err instanceof Error ? err.message : 'Failed to sign in',
    });
  }
}

let bootstrapped = false;

export function useAuthSession() {
  const [state, setState] = useState<SessionState>(
    cachedSession ?? { ready: false, user: null, patientId: DEMO_PATIENT_ID, error: null },
  );
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    listeners.add(setState);
    if (!bootstrapped) {
      bootstrapped = true;
      bootstrap();
    }
    return () => {
      mounted.current = false;
      listeners.delete(setState);
    };
  }, []);

  return state;
}
