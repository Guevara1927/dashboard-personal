'use client';

import { useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader, LinksEditor, AttachmentPicker, downloadAttachment } from '@/components/common';
import { Button, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import { formatDate, todayISODate } from '@/lib/time';
import type { AgendaEvent, Area, Attachment, LinkItem, Paginated, Task } from '@/lib/types';

interface FormState {
  title: string;
  occupation: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  areaId: string;
  taskId: string;
  links: LinkItem[];
  attachments: Attachment[];
}

const emptyForm = (date: string): FormState => ({
  title: '',
  occupation: '',
  description: '',
  date,
  startTime: '',
  endTime: '',
  areaId: '',
  taskId: '',
  links: [],
  attachments: [],
});

export default function AgendaPage() {
  const { can } = useAuth();
  const { push } = useToast();
  const [month, setMonth] = useState(() => todayISODate().slice(0, 7));
  const range = useMemo(() => {
    const from = `${month}-01`;
    const d = new Date(from + 'T00:00:00Z');
    d.setUTCMonth(d.getUTCMonth() + 1);
    return { from, to: d.toISOString().slice(0, 10) };
  }, [month]);

  const { data, reload } = useApi<AgendaEvent[]>(`/agenda?from=${range.from}&to=${range.to}`, [range.from]);
  const { data: areas } = useApi<Area[]>('/areas');
  const { data: tasks } = useApi<Paginated<Task>>('/tasks?pageSize=100');
  const { busy, run } = useMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AgendaEvent | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(todayISODate()));

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm(todayISODate()));
    setOpen(true);
  };
  const openEdit = (ev: AgendaEvent) => {
    setEditing(ev);
    setForm({
      title: ev.title,
      occupation: ev.occupation,
      description: ev.description ?? '',
      date: ev.date.slice(0, 10),
      startTime: ev.startTime ?? '',
      endTime: ev.endTime ?? '',
      areaId: ev.areaId ?? '',
      taskId: ev.taskId ?? '',
      links: ev.links.map((l) => ({ url: l.url, label: l.label ?? '' })),
      attachments: ev.attachments.map((a) => a.attachment),
    });
    setOpen(true);
  };

  const payload = () => ({
    title: form.title,
    occupation: form.occupation,
    description: form.description || undefined,
    date: new Date(form.date).toISOString(),
    startTime: form.startTime || undefined,
    endTime: form.endTime || undefined,
    areaId: form.areaId || null,
    taskId: form.taskId || null,
    links: form.links.filter((l) => l.url).map((l) => ({ url: l.url, label: l.label || undefined })),
    attachmentIds: form.attachments.map((a) => a.id),
  });

  const save = async () => {
    const res = await run(() =>
      editing
        ? api.patch(`agenda/${editing.id}`, { json: payload() }).json()
        : api.post('agenda', { json: payload() }).json(),
    );
    if (res.ok) {
      push('success', editing ? 'Evento actualizado' : 'Evento creado');
      setOpen(false);
      reload();
    } else push('error', res.error);
  };

  const remove = async (ev: AgendaEvent) => {
    const res = await run(() => api.delete(`agenda/${ev.id}`).json());
    if (res.ok) {
      push('success', 'Evento eliminado');
      reload();
    } else push('error', res.error);
  };

  const byDate = useMemo(() => {
    const map = new Map<string, AgendaEvent[]>();
    for (const ev of data ?? []) {
      const k = ev.date.slice(0, 10);
      map.set(k, [...(map.get(k) ?? []), ev]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [data]);

  return (
    <div>
      <PageHeader
        title="Agenda"
        subtitle="Eventos por fecha con ocupación, hora, descripción, links y adjuntos"
        action={can('agenda:create') && <Button onClick={openNew}>+ Nuevo evento</Button>}
      />

      <div className="mb-4 flex items-center gap-2">
        <label className="text-sm text-slate-500">Mes</label>
        <input type="month" className={inputCls} value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>

      {byDate.length === 0 ? (
        <EmptyState text="Sin eventos este mes" />
      ) : (
        <div className="space-y-5">
          {byDate.map(([date, events]) => (
            <div key={date}>
              <h2 className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-300">{formatDate(date)}</h2>
              <div className="space-y-2">
                {events
                  .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
                  .map((ev) => (
                    <article
                      key={ev.id}
                      className="rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium">
                            {ev.startTime && <span className="mr-2 tabular-nums text-slate-500">{ev.startTime}{ev.endTime ? `–${ev.endTime}` : ''}</span>}
                            {ev.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {ev.occupation}
                            {ev.area && <span className="ml-2" style={{ color: ev.area.color }}>● {ev.area.name}</span>}
                            {ev.task && <span className="ml-2">↔ {ev.task.title}</span>}
                          </p>
                        </div>
                        <div className="flex gap-2 text-xs">
                          {can('agenda:update') && (
                            <button className="text-slate-500 hover:underline" onClick={() => openEdit(ev)}>
                              editar
                            </button>
                          )}
                          {can('agenda:delete') && (
                            <button
                              className="text-red-600 hover:underline"
                              onClick={() => window.confirm('¿Eliminar evento?') && remove(ev)}
                            >
                              eliminar
                            </button>
                          )}
                        </div>
                      </div>
                      {ev.description && <p className="mt-1 text-xs text-slate-500">{ev.description}</p>}
                      {(ev.links.length > 0 || ev.attachments.length > 0) && (
                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                          {ev.links.map((l, i) => (
                            <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">
                              {l.label || 'link'}
                            </a>
                          ))}
                          {ev.attachments.map((a) => (
                            <button
                              key={a.attachment.id}
                              className="text-brand-600 underline"
                              onClick={() => downloadAttachment(a.attachment.id, a.attachment.originalName)}
                            >
                              📎 {a.attachment.originalName}
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} title={editing ? 'Editar evento' : 'Nuevo evento'} onClose={() => setOpen(false)} wide>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título">
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Ocupación" hint="clase, reunión, estudio, trámite…">
            <input className={inputCls} value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} />
          </Field>
          <Field label="Fecha">
            <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Hora inicio">
              <input type="time" className={inputCls} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </Field>
            <Field label="Hora fin">
              <input type="time" className={inputCls} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </Field>
          </div>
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
          <Field label="Tarea relacionada">
            <select className={inputCls} value={form.taskId} onChange={(e) => setForm({ ...form, taskId: e.target.value })}>
              <option value="">Ninguna</option>
              {tasks?.items.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <textarea className={inputCls} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1 text-sm font-medium">Links</p>
            <LinksEditor value={form.links} onChange={(links) => setForm({ ...form, links })} />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1 text-sm font-medium">Adjuntos</p>
            <AttachmentPicker value={form.attachments} onChange={(attachments) => setForm({ ...form, attachments })} />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={busy || !form.title || !form.occupation}>
            Guardar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
