'use client';

import { useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader } from '@/components/common';
import { Badge, Button, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import type { PermissionInfo, RoleInfo } from '@/lib/types';

export default function RolesPage() {
  const { can } = useAuth();
  const { push } = useToast();
  const { data: roles, reload } = useApi<RoleInfo[]>('/roles');
  const { data: perms } = useApi<PermissionInfo[]>('/permissions');
  const { run, busy } = useMutation();

  const groups = useMemo(() => {
    const m = new Map<string, PermissionInfo[]>();
    for (const p of perms ?? []) m.set(p.group, [...(m.get(p.group) ?? []), p]);
    return [...m.entries()];
  }, [perms]);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<RoleInfo | null>(null);
  const [form, setForm] = useState({ key: '', name: '', description: '', permissionKeys: [] as string[] });

  const openNew = () => {
    setEditing(null);
    setForm({ key: '', name: '', description: '', permissionKeys: [] });
    setOpen(true);
  };
  const openEdit = (r: RoleInfo) => {
    setEditing(r);
    setForm({ key: r.key, name: r.name, description: r.description ?? '', permissionKeys: [...r.permissions] });
    setOpen(true);
  };

  const toggle = (key: string) =>
    setForm((f) => ({
      ...f,
      permissionKeys: f.permissionKeys.includes(key)
        ? f.permissionKeys.filter((k) => k !== key)
        : [...f.permissionKeys, key],
    }));

  const toggleGroup = (groupPerms: PermissionInfo[]) => {
    const keys = groupPerms.map((p) => p.key);
    const allOn = keys.every((k) => form.permissionKeys.includes(k));
    setForm((f) => ({
      ...f,
      permissionKeys: allOn
        ? f.permissionKeys.filter((k) => !keys.includes(k))
        : [...new Set([...f.permissionKeys, ...keys])],
    }));
  };

  const save = async () => {
    const res = await run(() =>
      editing
        ? api
            .patch(`roles/${editing.id}`, {
              json: { name: form.name, description: form.description || null, permissionKeys: form.permissionKeys },
            })
            .json()
        : api
            .post('roles', {
              json: { key: form.key, name: form.name, description: form.description || undefined, permissionKeys: form.permissionKeys },
            })
            .json(),
    );
    if (res.ok) {
      push('success', editing ? 'Rol actualizado' : 'Rol creado');
      setOpen(false);
      reload();
    } else push('error', res.error);
  };

  const remove = async (r: RoleInfo) => {
    if (!window.confirm(`¿Eliminar el rol ${r.key}?`)) return;
    const res = await run(() => api.delete(`roles/${r.id}`).json());
    if (res.ok) reload();
    else push('error', res.error);
  };

  const isAdminRole = editing?.key === 'ADMIN';

  return (
    <div>
      <PageHeader
        title="Roles y permisos"
        subtitle="Control de acceso basado en roles (RBAC). El rol ADMIN siempre tiene todos los permisos."
        action={can('role:manage') && <Button onClick={openNew}>+ Nuevo rol</Button>}
      />

      {!roles || roles.length === 0 ? (
        <EmptyState text="Sin roles" />
      ) : (
        <div className="space-y-3">
          {roles.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {r.name} <span className="text-xs text-slate-400">({r.key})</span>
                    {r.isSystem && <Badge>sistema</Badge>}
                  </p>
                  <p className="text-xs text-slate-500">{r.description}</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>{r.users} usuario(s)</span>
                  <span>{r.key === 'ADMIN' ? 'todos' : r.permissions.length} permisos</span>
                  {can('role:manage') && (
                    <button className="text-slate-600 hover:underline" onClick={() => openEdit(r)}>
                      editar
                    </button>
                  )}
                  {can('role:manage') && !r.isSystem && (
                    <button className="text-red-600 hover:underline" onClick={() => remove(r)}>
                      eliminar
                    </button>
                  )}
                </div>
              </div>
              {r.key !== 'ADMIN' && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {r.permissions.slice(0, 24).map((p) => (
                    <span key={p} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800">
                      {p}
                    </span>
                  ))}
                  {r.permissions.length > 24 && <span className="text-[11px] text-slate-400">+{r.permissions.length - 24}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={open} title={editing ? `Editar rol ${editing.key}` : 'Nuevo rol'} onClose={() => setOpen(false)} wide>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {!editing && (
              <Field label="Clave" hint="MAYÚSCULAS_CON_GUION_BAJO">
                <input className={inputCls} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })} />
              </Field>
            )}
            <Field label="Nombre">
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
          </div>
          <Field label="Descripción">
            <input className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>

          {isAdminRole ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
              El rol ADMIN tiene todos los permisos por diseño y no se puede modificar.
            </p>
          ) : (
            <div className="max-h-80 space-y-3 overflow-y-auto rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              {groups.map(([group, list]) => {
                const allOn = list.every((p) => form.permissionKeys.includes(p.key));
                return (
                  <div key={group}>
                    <label className="flex items-center gap-2 text-sm font-semibold">
                      <input type="checkbox" checked={allOn} onChange={() => toggleGroup(list)} />
                      {group}
                    </label>
                    <div className="ml-5 grid gap-1 sm:grid-cols-2">
                      {list.map((p) => (
                        <label key={p.id} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <input type="checkbox" checked={form.permissionKeys.includes(p.key)} onChange={() => toggle(p.key)} />
                          {p.key} <span className="text-slate-400">— {p.description}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={busy || !form.name || (!editing && !form.key)}>
              Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
