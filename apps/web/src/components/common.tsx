'use client';

import { useState } from 'react';
import { API_URL, api, errorMessage } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { useToast } from './toast';
import { Button, inputCls } from './ui';
import type { Attachment, LinkItem } from '@/lib/types';

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
    </div>
  );
}

export function ProgressBar({ percent, label }: { percent: number; label?: string }) {
  const p = Math.min(Math.max(percent, 0), 100);
  return (
    <div>
      {label && (
        <div className="mb-1 flex justify-between text-xs text-slate-500">
          <span>{label}</span>
          <span>{p}%</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-brand-500 transition-all"
          role="progressbar"
          aria-valuenow={p}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ width: `${p}%` }}
        />
      </div>
    </div>
  );
}

/** Editor de una lista de links (url + etiqueta). */
export function LinksEditor({
  value,
  onChange,
}: {
  value: LinkItem[];
  onChange: (links: LinkItem[]) => void;
}) {
  return (
    <div className="space-y-2">
      {value.map((l, i) => (
        <div key={i} className="flex gap-2">
          <input
            className={inputCls + ' flex-1'}
            placeholder="https://…"
            value={l.url}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
          />
          <input
            className={inputCls + ' w-32'}
            placeholder="Etiqueta"
            value={l.label ?? ''}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
          />
          <Button type="button" variant="ghost" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            ✕
          </Button>
        </div>
      ))}
      <Button type="button" variant="subtle" onClick={() => onChange([...value, { url: '', label: '' }])}>
        + Añadir link
      </Button>
    </div>
  );
}

/** Selector/subidor de adjuntos. Devuelve la lista de IDs seleccionados. */
export function AttachmentPicker({
  value,
  onChange,
}: {
  value: Attachment[];
  onChange: (items: Attachment[]) => void;
}) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${API_URL}/api/attachments`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${useAuth.getState().accessToken}` },
        body: fd,
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? 'Error al subir');
      const att = (await res.json()) as Attachment;
      onChange([...value, att]);
      push('success', 'Archivo subido');
    } catch (e) {
      push('error', await errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <ul className="space-y-1">
        {value.map((a) => (
          <li key={a.id} className="flex items-center justify-between rounded bg-slate-100 px-2 py-1 text-xs dark:bg-slate-800">
            <span className="truncate">{a.originalName}</span>
            <button type="button" className="text-red-600" onClick={() => onChange(value.filter((x) => x.id !== a.id))}>
              quitar
            </button>
          </li>
        ))}
      </ul>
      <input
        type="file"
        disabled={busy}
        className="text-xs"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export async function downloadAttachment(id: string, name: string) {
  const blob = await api.get(`attachments/${id}/download`).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
