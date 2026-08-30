'use client';

import { useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader, LinksEditor, AttachmentPicker, downloadAttachment } from '@/components/common';
import { Badge, Button, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import { formatDate } from '@/lib/time';
import type { Area, Attachment, LinkItem, Paginated, Priority, Task, TaskStatus } from '@/lib/types';

const STATUSES: { key: TaskStatus; label: string; color: string }[] = [
  { key: 'PENDIENTE', label: 'Pendiente', color: '#0ea5e9' },
  { key: 'EN_PROGRESO', label: 'En progreso', color: '#f59e0b' },
  { key: 'EN_PAUSA', label: 'En pausa', color: '#8b5cf6' },
  { key: 'COMPLETADA', label: 'Completada', color: '#22c55e' },
  { key: 'CANCELADA', label: 'Cancelada', color: '#94a3b8' },
];
const PRIORITIES: Priority[] = ['BAJA', 'MEDIA', 'ALTA', 'URGENTE'];

interface FormState {
  title: string;
  description: string;
  areaId: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  estimatedMinutes: string;
  links: LinkItem[];
  attachments: Attachment[];
}
const emptyForm: FormState = {
  title: '',
  description: '',
  areaId: '',
  status: 'PENDIENTE',
  priority: 'MEDIA',
  dueDate: '',
  estimatedMinutes: '',
  links: [],
  attachments: [],
};

export default function TareasPage() {
  const { can } = useAuth();
  const { push } = useToast();
  const [filters, setFilters] = useState({ status: '', areaId: '', search: '' });
  const query = useMemo(() => {
    const p = new URLSearchParams({ pageSize: '100' });
    if (filters.status) p.set('status', filters.status);
    if (filters.areaId) p.set('areaId', filters.areaId);
    if (filters.search) p.set('search', filters.search);
    return p.toString();
  }, [filters]);

  const { data, reload } = useApi<Paginated<Task>>(`/tasks?${query}`, [query]);
  const { data: areas } = useApi<Area[]>('/areas');
  const { busy, run } = useMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };
  const openEdit = (t: Task) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description ?? '',
      areaId: t.areaId ?? '',
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate ? t.dueDate.slice(0, 10) : '',
      estimatedMinutes: t.estimatedMinutes?.toString() ?? '',
      links: t.links.map((l) => ({ url: l.url, label: l.label ?? '' })),
      attachments: t.attachments.map((a) => a.attachment),
    });
    setOpen(true);
  };

  const payload = () => ({
    title: form.title,
    description: form.description || undefined,
    areaId: form.areaId || null,
    status: form.status,
    priority: form.priority,
    dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
    estimatedMinutes: form.estimatedMinutes ? Number(form.estimatedMinutes) : null,
    links: form.links.filter((l) => l.url).map((l) => ({ url: l.url, label: l.label || undefined })),
    attachmentIds: form.attachments.map((a) => a.id),
  });

  const save = async () => {
    const res = await run(() =>
      editing
        ? api.patch(`tasks/${editing.id}`, { json: payload() }).json()
        : api.post('tasks', { json: payload() }).json(),
    );
    if (res.ok) {
      push('success', editing ? 'Tarea actualizada' : 'Tarea creada');
      setOpen(false);
      reload();
    } else push('error', res.error);
  };

  const changeStatus = async (t: Task, status: TaskStatus) => {
    const res = await run(() => api.patch(`tasks/${t.id}/status`, { json: { status } }).json());
    if (res.ok) reload();
    else push('error', res.error);
  };

  const remove = async (t: Task) => {
    const res = await run(() => api.delete(`tasks/${t.id}`).json());
    if (res.ok) {
      push('success', 'Tarea eliminada');
      reload();
    } else push('error', res.error);
  };

  const grouped = (status: TaskStatus) => (data?.items ?? []).filter((t) => t.status === status);

  return (
    <div>
      <PageHeader
        title="Tareas"
        subtitle="Realizadas, faltantes y en pausa"
        action={can('task:create') && <Button onClick={openNew}>+ Nueva tarea</Button>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className={inputCls}
          placeholder="Buscar…"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select className={inputCls} value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">Todos los estados</option>
          {STATUSES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <select className={inputCls} value={filters.areaId} onChange={(e) => setFilters({ ...filters, areaId: e.target.value })}>
          <option value="">Todas las áreas</option>
          {areas?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {STATUSES.filter((s) => !filters.status || filters.status === s.key).map((s) => (
          <div key={s.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/50">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
              {s.label} <span className="text-slate-400">({grouped(s.key).length})</span>
            </h2>
            <div className="space-y-2">
              {grouped(s.key).length === 0 && <p className="px-1 text-xs text-slate-400">—</p>}
              {grouped(s.key).map((t) => (
                <article key={t.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{t.title}</p>
                    <Badge color={priorityColor(t.priority)}>{t.priority}</Badge>
                  </div>
                  {t.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{t.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {t.area && <span className="rounded px-1.5 py-0.5" style={{ background: t.area.color + '22', color: t.area.color }}>{t.area.name}</span>}
                    {t.dueDate && <span>⏰ {formatDate(t.dueDate)}</span>}
                    {t.links.map((l, i) => (
                      <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">
                        {l.label || 'link'}
                      </a>
                    ))}
                    {t.attachments.map((a) => (
                      <button
                        key={a.attachment.id}
                        className="text-brand-600 underline"
                        onClick={() => downloadAttachment(a.attachment.id, a.attachment.originalName)}
                      >
                        📎 {a.attachment.originalName}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {can('task:update') && (
                      <select
                        className="rounded border border-slate-300 bg-white px-1 py-0.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        value={t.status}
                        onChange={(e) => changeStatus(t, e.target.value as TaskStatus)}
                      >
                        {STATUSES.map((x) => (
                          <option key={x.key} value={x.key}>
                            {x.label}
                          </option>
                        ))}
                      </select>
                    )}
                    {can('task:update') && (
                      <button className="text-xs text-slate-500 hover:underline" onClick={() => openEdit(t)}>
                        editar
                      </button>
                    )}
                    {can('task:delete') && (
                      <button className="text-xs text-red-600 hover:underline" onClick={() => window.confirm('¿Eliminar tarea?') && remove(t)}>
                        eliminar
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>

      {data && data.items.length === 0 && <EmptyState text="No hay tareas con estos filtros" />}

      <Modal open={open} title={editing ? 'Editar tarea' : 'Nueva tarea'} onClose={() => setOpen(false)} wide>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título">
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Área">
            <select className={inputCls} value={form.areaId} onChange={(e) => setForm({ ...form, areaId: e.target.value })}>
              <option value="">Sin área</option>
              {areas?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Estado">
            <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
              {STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Prioridad">
            <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Fecha límite">
            <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </Field>
          <Field label="Minutos estimados">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={form.estimatedMinutes}
              onChange={(e) => setForm({ ...form, estimatedMinutes: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1 text-sm font-medium">Links</p>
            <LinksEditor value={form.links} onChange={(links) => setForm({ ...form, links })} />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1 text-sm font-medium">Archivos adjuntos</p>
            <AttachmentPicker value={form.attachments} onChange={(attachments) => setForm({ ...form, attachments })} />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={busy || !form.title}>
            Guardar
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function priorityColor(p: Priority) {
  return { BAJA: '#64748b', MEDIA: '#0ea5e9', ALTA: '#f59e0b', URGENTE: '#ef4444' }[p];
}
