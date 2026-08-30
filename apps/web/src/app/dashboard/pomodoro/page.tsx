'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader } from '@/components/common';
import { Button, ConfirmButton, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import type { MusicLink, PomodoroPreset, PomodoroSession } from '@/lib/types';

type Phase = 'focus' | 'short' | 'long';

export default function PomodoroPage() {
  const { can } = useAuth();
  const { push } = useToast();
  const { data: presets, reload: reloadPresets } = useApi<PomodoroPreset[]>('/pomodoro/presets');
  const { data: music, reload: reloadMusic } = useApi<MusicLink[]>('/pomodoro/music');
  const { data: sessions, reload: reloadSessions } = useApi<PomodoroSession[]>('/pomodoro/sessions?limit=20');
  const { run } = useMutation();

  const [presetId, setPresetId] = useState<string>('');
  const preset = presets?.find((p) => p.id === presetId) ?? presets?.find((p) => p.isDefault) ?? presets?.[0];

  useEffect(() => {
    if (!presetId && preset) setPresetId(preset.id);
  }, [preset, presetId]);

  // ----- Timer -----
  const [phase, setPhase] = useState<Phase>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [round, setRound] = useState(1);
  const sessionIdRef = useRef<string | null>(null);
  const focusAccumRef = useRef(0);

  const phaseSeconds = useCallback(
    (ph: Phase) => {
      if (!preset) return 25 * 60;
      return (ph === 'focus' ? preset.focusMinutes : ph === 'short' ? preset.shortBreakMinutes : preset.longBreakMinutes) * 60;
    },
    [preset],
  );

  useEffect(() => {
    if (!running) setSecondsLeft(phaseSeconds(phase));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetId, phase]);

  const finishSession = useCallback(
    async (status: 'COMPLETADA' | 'CANCELADA') => {
      if (!sessionIdRef.current) return;
      await run(() =>
        api
          .patch(`pomodoro/sessions/${sessionIdRef.current}`, {
            json: { status, focusSeconds: focusAccumRef.current, completedRounds: round - 1 },
          })
          .json(),
      );
      sessionIdRef.current = null;
      focusAccumRef.current = 0;
      reloadSessions();
    },
    [round, run, reloadSessions],
  );

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (phase === 'focus') focusAccumRef.current += 1;
        if (s <= 1) {
          // fin de fase
          if (phase === 'focus') {
            const nextRound = round + 1;
            const isLong = preset && (round % preset.roundsBeforeLongBreak === 0);
            setRound(nextRound);
            setPhase(isLong ? 'long' : 'short');
            push('info', '¡Fase de enfoque completa! Toca descanso.');
          } else {
            setPhase('focus');
            push('info', 'Descanso terminado, de vuelta al enfoque.');
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, phase, round, preset, push]);

  const start = async () => {
    if (!sessionIdRef.current && phase === 'focus') {
      const res = await run(() =>
        api.post('pomodoro/sessions', { json: presetId ? { presetId } : {} }).json<PomodoroSession>(),
      );
      if (res.ok) sessionIdRef.current = res.data.id;
    }
    setRunning(true);
  };
  const pause = () => setRunning(false);
  const reset = async () => {
    setRunning(false);
    setPhase('focus');
    setRound(1);
    setSecondsLeft(phaseSeconds('focus'));
    await finishSession('CANCELADA');
  };
  const stopAndSave = async () => {
    setRunning(false);
    await finishSession('COMPLETADA');
    setPhase('focus');
    setRound(1);
    push('success', 'Sesión guardada');
  };

  const mm = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const ss = (secondsLeft % 60).toString().padStart(2, '0');
  const total = phaseSeconds(phase);
  const pct = total ? ((total - secondsLeft) / total) * 100 : 0;

  // ----- Music mini player -----
  const [nowPlaying, setNowPlaying] = useState<MusicLink | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader title="Pomodoro" subtitle="Cronometra tu estudio y escucha tu música de enfoque" />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Timer */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex justify-center gap-2 text-xs">
            {(['focus', 'short', 'long'] as Phase[]).map((ph) => (
              <button
                key={ph}
                onClick={() => !running && setPhase(ph)}
                className={
                  'rounded-full px-3 py-1 ' +
                  (phase === ph ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800')
                }
              >
                {ph === 'focus' ? 'Enfoque' : ph === 'short' ? 'Descanso corto' : 'Descanso largo'}
              </button>
            ))}
          </div>

          <div className="relative mx-auto my-4 grid h-56 w-56 place-items-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="6" />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="currentColor"
                className="text-brand-500"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 45}
                strokeDashoffset={(2 * Math.PI * 45 * (100 - pct)) / 100}
              />
            </svg>
            <div>
              <p className="text-5xl font-bold tabular-nums">
                {mm}:{ss}
              </p>
              <p className="text-xs text-slate-500">Ronda {round}</p>
            </div>
          </div>

          <div className="mb-4">
            <select className={inputCls} value={presetId} onChange={(e) => setPresetId(e.target.value)} disabled={running}>
              {presets?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.focusMinutes}/{p.shortBreakMinutes}/{p.longBreakMinutes}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {!running ? (
              <Button onClick={start}>▶ Iniciar</Button>
            ) : (
              <Button variant="subtle" onClick={pause}>
                ⏸ Pausar
              </Button>
            )}
            <Button variant="ghost" onClick={reset}>
              ↺ Reiniciar
            </Button>
            <Button variant="primary" onClick={stopAndSave}>
              ✔ Terminar y guardar
            </Button>
          </div>
        </div>

        {/* Music */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">Música de enfoque</h2>
            <span className="text-xs text-slate-400">{music?.length ?? 0}/5</span>
          </div>

          {nowPlaying && (
            <div className="mb-3 overflow-hidden rounded-lg">
              <iframe
                title={nowPlaying.title}
                width="100%"
                height="170"
                src={`https://www.youtube.com/embed/${nowPlaying.youtubeId}?autoplay=1`}
                allow="autoplay; encrypted-media"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}

          <MusicManager music={music ?? []} onChange={reloadMusic} onPlay={setNowPlaying} canEdit={can('music:create')} />
        </div>
      </div>

      {/* Presets manager */}
      <PresetManager presets={presets ?? []} reload={reloadPresets} canEdit={can('pomodoro:create')} />

      {/* Historial */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-2 font-semibold">Historial reciente</h2>
        {!sessions || sessions.length === 0 ? (
          <EmptyState text="Sin sesiones registradas" />
        ) : (
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2">
                <span>
                  {new Date(s.startedAt).toLocaleString('es-CO')} · {Math.round(s.focusSeconds / 60)} min · {s.completedRounds} rondas
                </span>
                <span className="text-xs text-slate-400">{s.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------- Music sub-component ---------- */
function MusicManager({
  music,
  onChange,
  onPlay,
  canEdit,
}: {
  music: MusicLink[];
  onChange: () => void;
  onPlay: (m: MusicLink) => void;
  canEdit: boolean;
}) {
  const { push } = useToast();
  const { run } = useMutation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', url: '' });

  const add = async () => {
    const res = await run(() => api.post('pomodoro/music', { json: form }).json());
    if (res.ok) {
      push('success', 'Link agregado');
      setForm({ title: '', url: '' });
      setOpen(false);
      onChange();
    } else push('error', res.error);
  };
  const del = async (id: string) => {
    const res = await run(() => api.delete(`pomodoro/music/${id}`).json());
    if (res.ok) onChange();
    else push('error', res.error);
  };

  return (
    <div>
      <ul className="space-y-1">
        {music
          .sort((a, b) => a.position - b.position)
          .map((m) => (
            <li key={m.id} className="flex items-center justify-between rounded bg-slate-100 px-2 py-1.5 text-sm dark:bg-slate-800">
              <button className="truncate text-left" onClick={() => onPlay(m)} title="Reproducir">
                ▶ {m.title}
              </button>
              {canEdit && (
                <button className="ml-2 text-xs text-red-600" onClick={() => del(m.id)}>
                  ✕
                </button>
              )}
            </li>
          ))}
      </ul>
      {canEdit && music.length < 5 && (
        <Button variant="subtle" className="mt-2 w-full" onClick={() => setOpen(true)}>
          + Añadir link de YouTube
        </Button>
      )}

      <Modal open={open} title="Nuevo link de música" onClose={() => setOpen(false)}>
        <div className="space-y-3">
          <Field label="Título">
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="URL o ID de YouTube">
            <input
              className={inputCls}
              placeholder="https://www.youtube.com/watch?v=…"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={add} disabled={!form.title || !form.url}>
              Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ---------- Preset sub-component ---------- */
function PresetManager({
  presets,
  reload,
  canEdit,
}: {
  presets: PomodoroPreset[];
  reload: () => void;
  canEdit: boolean;
}) {
  const { push } = useToast();
  const { run } = useMutation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    roundsBeforeLongBreak: 4,
    isDefault: false,
  });

  const add = async () => {
    const res = await run(() => api.post('pomodoro/presets', { json: form }).json());
    if (res.ok) {
      push('success', 'Preset creado');
      setOpen(false);
      reload();
    } else push('error', res.error);
  };
  const del = async (id: string) => {
    const res = await run(() => api.delete(`pomodoro/presets/${id}`).json());
    if (res.ok) reload();
    else push('error', res.error);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Presets de tiempo</h2>
        {canEdit && (
          <Button variant="subtle" onClick={() => setOpen(true)}>
            + Nuevo preset
          </Button>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {presets.map((p) => (
          <div key={p.id} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700">
            <p className="font-medium">
              {p.name} {p.isDefault && <span className="text-xs text-brand-600">(predeterminado)</span>}
            </p>
            <p className="text-xs text-slate-500">
              Enfoque {p.focusMinutes}m · corto {p.shortBreakMinutes}m · largo {p.longBreakMinutes}m · {p.roundsBeforeLongBreak} rondas
            </p>
            {canEdit && (
              <ConfirmButton message={`¿Eliminar preset "${p.name}"?`} onConfirm={() => del(p.id)}>
                Eliminar
              </ConfirmButton>
            )}
          </div>
        ))}
      </div>

      <Modal open={open} title="Nuevo preset" onClose={() => setOpen(false)}>
        <div className="space-y-3">
          <Field label="Nombre">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Enfoque (min)">
              <input type="number" className={inputCls} value={form.focusMinutes} onChange={(e) => setForm({ ...form, focusMinutes: +e.target.value })} />
            </Field>
            <Field label="Corto (min)">
              <input type="number" className={inputCls} value={form.shortBreakMinutes} onChange={(e) => setForm({ ...form, shortBreakMinutes: +e.target.value })} />
            </Field>
            <Field label="Largo (min)">
              <input type="number" className={inputCls} value={form.longBreakMinutes} onChange={(e) => setForm({ ...form, longBreakMinutes: +e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Rondas antes de descanso largo">
              <input
                type="number"
                className={inputCls}
                value={form.roundsBeforeLongBreak}
                onChange={(e) => setForm({ ...form, roundsBeforeLongBreak: +e.target.value })}
              />
            </Field>
            <label className="mt-6 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
              Predeterminado
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={add} disabled={!form.name}>
              Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
