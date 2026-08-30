'use client';

import { useMemo, useState } from 'react';
import { API_URL, api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader, downloadAttachment } from '@/components/common';
import { Badge, Button, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import type { Area, Attachment, Resource, ResourceKind } from '@/lib/types';

export default function RecursosPage() {
  const { can } = useAuth();
  const { push } = useToast();
  const [filters, setFilters] = useState({ kind: '', areaId: '', search: '' });
  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (filters.kind) p.set('kind', filters.kind);
    if (filters.areaId) p.set('areaId', filters.areaId);
    if (filters.search) p.set('search', filters.search);
    return p.toString();
  }, [filters]);

  const { data, reload } = useApi<Resource[]>(`/resources?${query}`, [query]);
  const { data: areas } = useApi<Area[]>('/areas');
  const { run, busy } = useMutation();

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ResourceKind>('LINK');
  const [form, setForm] = useState({ title: '', description: '', url: '', areaId: '', tags: '' });
  const [file, setFile] = useState<Attachment | null>(null);

  const openNew = () => {
    setKind('LINK');
    setForm({ title: '', description: '', url: '', areaId: '', tags: '' });
    setFile(null);
    setOpen(true);
  };

  const uploadFile = async (f: File) => {
    const fd = new FormData();
    fd.append('file', f);
    const res = await fetch(`${API_URL}/api/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${useAuth.getState().accessToken}` },
      body: fd,
    });
    if (!res.ok) {
      push('error', 'No se pudo subir el archivo');
      return;
    }
    setFile((await res.json()) as Attachment);
  };

  const save = async () => {
    const body: Record<string, unknown> = {
      kind,
      title: form.title,
      description: form.description || undefined,
      areaId: form.areaId || null,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };
    if (kind === 'LINK') body.url = form.url;
    else body.attachmentId = file?.id;

    const res = await run(() => api.post('resources', { json: body }).json());
    if (res.ok) {
      push('success', 'Recurso creado');
      setOpen(false);
      reload();
    } else push('error', res.error);
  };

  const remove = async (r: Resource) => {
    if (!window.confirm('¿Eliminar recurso?')) return;
    const res = await run(() => api.delete(`resources/${r.id}`).json());
    if (res.ok) reload();
    else push('error', res.error);
  };

  return (
    <div>
      <PageHeader
        title="Recursos educativos"
        subtitle="Links y archivos de estudio, con etiquetas y área"
        action={can('resource:create') && <Button onClick={openNew}>+ Nuevo recurso</Button>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className={inputCls}
          placeholder="Buscar…"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select className={inputCls} value={filters.kind} onChange={(e) => setFilters({ ...filters, kind: e.target.value })}>
          <option value="">Todo</option>
          <option value="LINK">Links</option>
          <option value="ARCHIVO">Archivos</option>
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

      {!data || data.length === 0 ? (
        <EmptyState text="Sin recursos" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((r) => (
            <div key={r.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{r.title}</p>
                <Badge>{r.kind === 'LINK' ? '🔗 link' : '📄 archivo'}</Badge>
              </div>
              {r.description && <p className="mt-1 text-sm text-slate-500">{r.description}</p>}
              <div className="mt-2 flex flex-wrap gap-1">
                {r.tags.map((t) => (
                  <Badge key={t.tag.id} color={t.tag.color}>
                    {t.tag.name}
                  </Badge>
                ))}
              </div>
              <div className="mt-3 flex gap-2 text-sm">
                {r.kind === 'LINK' && r.url && (
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">
                    Abrir
                  </a>
                )}
                {r.kind === 'ARCHIVO' && r.attachment && (
                  <button className="text-brand-600 underline" onClick={() => downloadAttachment(r.attachment!.id, r.attachment!.originalName)}>
                    Descargar
                  </button>
                )}
                {can('resource:delete') && (
                  <button className="ml-auto text-xs text-red-600 hover:underline" onClick={() => remove(r)}>
                    eliminar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} title="Nuevo recurso" onClose={() => setOpen(false)}>
        <div className="space-y-3">
          <div className="flex gap-2">
            {(['LINK', 'ARCHIVO'] as ResourceKind[]).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={
                  'rounded-full px-3 py-1 text-sm ' +
                  (kind === k ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800')
                }
              >
                {k === 'LINK' ? 'Link' : 'Archivo'}
              </button>
            ))}
          </div>
          <Field label="Título">
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          {kind === 'LINK' ? (
            <Field label="URL">
              <input className={inputCls} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            </Field>
          ) : (
            <Field label="Archivo">
              <input
                type="file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadFile(f);
                }}
              />
              {file && <span className="text-xs text-emerald-600">Subido: {file.originalName}</span>}
            </Field>
          )}
          <Field label="Descripción">
            <textarea className={inputCls} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
          <Field label="Etiquetas" hint="separadas por coma">
            <input className={inputCls} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={busy || !form.title || (kind === 'LINK' ? !form.url : !file)}>
              Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
