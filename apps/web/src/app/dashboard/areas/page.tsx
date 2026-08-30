'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader } from '@/components/common';
import { Badge, Button, ConfirmButton, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import type { Area } from '@/lib/types';

const empty = { name: '', color: '#2563eb', icon: 'folder', description: '' };

export default function AreasPage() {
  const { can } = useAuth();
  const { push } = useToast();
  const { data, reload } = useApi<Area[]>('/areas?archived=true');
  const { busy, run } = useMutation();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Area | null>(null);
  const [form, setForm] = useState(empty);

  const openNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (a: Area) => {
    setEditing(a);
    setForm({ name: a.name, color: a.color, icon: a.icon, description: a.description ?? '' });
    setOpen(true);
  };

  const save = async () => {
    const res = await run(() =>
      editing
        ? api.patch(`areas/${editing.id}`, { json: form }).json()
        : api.post('areas', { json: form }).json(),
    );
    if (res.ok) {
      push('success', editing ? 'Área actualizada' : 'Área creada');
      setOpen(false);
      reload();
    } else push('error', res.error);
  };

  const remove = async (a: Area) => {
    const res = await run(() => api.delete(`areas/${a.id}`).json());
    if (res.ok) {
      push('success', 'Área eliminada');
      reload();
    } else push('error', res.error);
  };

  return (
    <div>
      <PageHeader
        title="Áreas"
        subtitle="Agrupan tus tareas, eventos y recursos (Trabajo, Universidad, Personal…)"
        action={can('area:create') && <Button onClick={openNew}>+ Nueva área</Button>}
      />

      {!data || data.length === 0 ? (
        <EmptyState text="Sin áreas todavía" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: a.color }} />
                  {a.name}
                </span>
                {a.isArchived && <Badge>archivada</Badge>}
              </div>
              {a.description && <p className="mt-1 text-sm text-slate-500">{a.description}</p>}
              <p className="mt-2 text-xs text-slate-400">
                {a._count?.tasks ?? 0} tareas · {a._count?.resources ?? 0} recursos
              </p>
              <div className="mt-3 flex gap-2">
                {can('area:update') && (
                  <Button variant="subtle" onClick={() => openEdit(a)}>
                    Editar
                  </Button>
                )}
                {can('area:delete') && (
                  <ConfirmButton message={`¿Eliminar el área "${a.name}"?`} onConfirm={() => remove(a)}>
                    Eliminar
                  </ConfirmButton>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} title={editing ? 'Editar área' : 'Nueva área'} onClose={() => setOpen(false)}>
        <div className="space-y-3">
          <Field label="Nombre">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Color">
              <input
                type="color"
                className={inputCls + ' h-10'}
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
              />
            </Field>
            <Field label="Icono (nombre libre)">
              <input className={inputCls} value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
            </Field>
          </div>
          <Field label="Descripción">
            <textarea
              className={inputCls}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={busy}>
              Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
