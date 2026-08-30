'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { Button, Field, inputCls } from '@/components/ui';
import { LiveClock } from '@/components/live-clock';
import type { AuthResponse } from '@/lib/types';

export default function LoginPage() {
  const router = useRouter();
  const { push } = useToast();
  const { setSession, accessToken } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const [busy, setBusy] = useState(false);
  const [videoOk, setVideoOk] = useState(true);

  useEffect(() => {
    if (accessToken) router.replace('/dashboard');
  }, [accessToken, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const path = mode === 'login' ? 'auth/login' : 'auth/register';
      const payload =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : { email: form.email, password: form.password, name: form.name };
      const res = await api.post(path, { json: payload }).json<AuthResponse>();
      setSession(res);
      push('success', `Bienvenido, ${res.user.name}`);
      router.replace('/dashboard');
    } catch (err) {
      push('error', await errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      {/* ===== Video de fondo =====
          Coloca tu archivo en:  apps/web/public/media/login-bg.mp4
          (opcional: login-bg.webm y login-poster.jpg en la misma carpeta) */}
      {videoOk && (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          poster="/media/login-poster.jpg"
          onError={() => setVideoOk(false)}
          aria-hidden
        >
          <source src="/media/login-bg.webm" type="video/webm" />
          <source src="/media/login-bg.mp4" type="video/mp4" />
        </video>
      )}
      {/* Degradado de reserva si no hay video */}
      <div
        className={
          'absolute inset-0 ' +
          (videoOk
            ? 'bg-gradient-to-br from-slate-900/70 via-slate-900/50 to-brand-900/60'
            : 'animate-pulse bg-gradient-to-br from-brand-700 via-slate-800 to-slate-900')
        }
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white/95 p-7 shadow-2xl backdrop-blur dark:bg-slate-900/95">
        <h1 className="text-xl font-bold">Dashboard Personal</h1>
        <p className="mb-4 text-sm text-slate-500">
          {mode === 'login' ? 'Inicia sesión para continuar' : 'Crea tu cuenta'}
        </p>

        <div className="mb-4">
          <LiveClock compact />
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && (
            <Field label="Nombre">
              <input
                className={inputCls}
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
          )}
          <Field label="Correo">
            <input
              type="email"
              autoComplete="email"
              className={inputCls}
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label="Contraseña" hint={mode === 'register' ? 'Mínimo 10 caracteres' : undefined}>
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className={inputCls}
              required
              minLength={mode === 'register' ? 10 : 1}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Procesando…' : mode === 'login' ? 'Entrar' : 'Registrarme'}
          </Button>
        </form>

        <button
          className="mt-4 text-xs text-brand-600 hover:underline"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
        </button>
      </div>
    </div>
  );
}
