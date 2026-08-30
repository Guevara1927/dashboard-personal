'use client';

import ky, { HTTPError } from 'ky';
import { useAuth } from '@/store/auth';
import type { AuthResponse } from './types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
export const APP_TZ = process.env.NEXT_PUBLIC_APP_TIMEZONE ?? 'America/Bogota';

let refreshing: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const { refreshToken, setTokens, clear } = useAuth.getState();
  if (!refreshToken) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await ky
          .post(`${API_URL}/api/auth/refresh`, { json: { refreshToken }, retry: 0 })
          .json<AuthResponse>();
        setTokens(res.accessToken, res.refreshToken);
        return true;
      } catch {
        clear();
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

export const api = ky.create({
  prefixUrl: `${API_URL}/api`,
  retry: 0,
  timeout: 20_000,
  hooks: {
    beforeRequest: [
      (req) => {
        const token = useAuth.getState().accessToken;
        if (token) req.headers.set('Authorization', `Bearer ${token}`);
      },
    ],
    afterResponse: [
      async (req, _opts, res) => {
        if (res.status !== 401 || req.url.includes('/auth/')) return res;
        const ok = await tryRefresh();
        if (!ok) {
          if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
            window.location.href = '/login';
          }
          return res;
        }
        const token = useAuth.getState().accessToken;
        return ky(req, { headers: { Authorization: `Bearer ${token}` } });
      },
    ],
  },
});

/** Extrae un mensaje legible de un error de la API. */
export async function errorMessage(err: unknown): Promise<string> {
  if (err instanceof HTTPError) {
    try {
      const body = (await err.response.json()) as { message?: string | string[]; details?: unknown };
      const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
      if (body.details && Array.isArray(body.details)) {
        return `${msg ?? 'Error'} — ${(body.details as { path: string; message: string }[])
          .map((d) => `${d.path}: ${d.message}`)
          .join('; ')}`;
      }
      return msg ?? `Error ${err.response.status}`;
    } catch {
      return `Error ${err.response.status}`;
    }
  }
  if (err instanceof Error) return err.message;
  return 'Error desconocido';
}
