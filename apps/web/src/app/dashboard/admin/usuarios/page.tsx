'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader } from '@/components/common';
import { Badge, Button, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import { formatDate } from '@/lib/time';
import type { RoleInfo, UserInfo } from '@/lib/types';

export default function UsuariosPage() {
  const { can, user: me } = useAuth();
  const { push } = useToast();
  const { data: users, reload } = useApi<UserInfo[]>('/users');
  const { data: roles } = useApi<RoleInfo[]>('/roles');
  const { run, busy } = useMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UserInfo | null>(null);
  const [form, setForm] = useState({
    email: '',
    name: '',
    password: '',
    timezone: 'America/Bogota',
    isActive: true,
    roleKeys: [] as string[],
  });

  const openNew = () => {
    setEditing(null);
    setForm({ email: '', name: '', password: '', timezone: 'America/Bogota', isActive: true, roleKeys: ['ESTUDIANTE'] });
    setOpen(true);
  };
  const openEdit = (u: UserInfo) => {
    setEditing(u);
    setForm({
      email: u.email,
      name: u.name,
      password: '',
      timezone: u.timezone,
      isActive: u.isActive,
      roleKeys: u.roles.map((r) => r.role.key),
    });
    setOpen(true);
  };

  const toggleRole = (key: string) =>
    setForm((f) => ({
      ...f,
      roleKeys: f.roleKeys.includes(key) ? f.roleKeys.filter((k) => k !== key) : [...f.roleKeys, key],
    }));

  const save = async () => {
    const res = await run(() =>
      editing
        ? api
            .patch(`users/${editing.id}`, {
              json: {
                name: form.name,
                timezone: form.timezone,
                isActive: form.isActive,
                roleKeys: form.roleKeys,
                ...(form.password ? { password: form.password } : {}),
              },
            })
            .json()
        : api
            .post('users', {
              json: {
                email: form.email,
                name: form.name,
                password: form.password,
                timezone: form.timezone,
                isActive: form.isActive,
                roleKeys: form.roleKeys,
              },
            })
            .json(),
    );
    if (res.ok) {
      push('success', editing ? 'Usuario actualizado' : 'Usuario creado');
      setOpen(false);
      reload();
    } else push('error', res.error);
  };

  const remove = async (u: UserInfo) => {
    if (!window.confirm(`¿Eliminar a ${u.name}?`)) return;
    const res = await run(() => api.delete(`users/${u.id}`).json());
    if (res.ok) reload();
    else push('error', res.error);
  };

  return (
    <div>
      <PageHeader
        title="Usuarios"
        subtitle="Alta de usuarios y asignación de roles"
        action={can('user:create') && <Button onClick={openNew}>+ Nuevo usuario</Button>}
      />

      {!users || users.length === 0 ? (
        <EmptyState text="Sin usuarios" />
      ) : (
        <div className="table-scroll rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 dark:bg-slate-800">
              <tr>
                <th className="p-3">Nombre</th>
                <th className="p-3">Correo</th>
                <th className="p-3">Roles</th>
                <th className="p-3">Estado</th>
                <th className="p-3">Alta</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="p-3 font-medium">
                    {u.name}
                    {me?.id === u.id && <span className="ml-1 text-xs text-slate-400">(tú)</span>}
                  </td>
                  <td className="p-3 text-slate-500">{u.email}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((r) => (
                        <Badge key={r.role.id} color={r.role.key === 'ADMIN' ? '#dc2626' : '#2563eb'}>
                          {r.role.key}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="p-3">{u.isActive ? '🟢 activo' : '⚪ inactivo'}</td>
                  <td className="p-3 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="p-3 text-right">
                    {can('user:update') && (
                      <button className="text-xs text-slate-500 hover:underline" onClick={() => openEdit(u)}>
                        editar
                      </button>
                    )}
                    {can('user:delete') && me?.id !== u.id && (
                      <button className="ml-2 text-xs text-red-600 hover:underline" onClick={() => remove(u)}>
                        eliminar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} title={editing ? 'Editar usuario' : 'Nuevo usuario'} onClose={() => setOpen(false)}>
        <div className="space-y-3">
          {!editing && (
            <Field label="Correo">
              <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
          )}
          <Field label="Nombre">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label={editing ? 'Nueva contraseña (opcional)' : 'Contraseña'} hint="Mínimo 10 caracteres">
            <input type="password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <Field label="Zona horaria">
            <input className={inputCls} value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
          </Field>
          <div>
            <p className="mb-1 text-sm font-medium">Roles</p>
            <div className="flex flex-wrap gap-2">
              {roles?.map((r) => (
                <label key={r.id} className="flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-sm dark:border-slate-700">
                  <input type="checkbox" checked={form.roleKeys.includes(r.key)} onChange={() => toggleRole(r.key)} />
                  {r.key}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Cuenta activa
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={save}
              disabled={
                busy ||
                !form.name ||
                form.roleKeys.length === 0 ||
                (!editing && (!form.email || form.password.length < 10))
              }
            >
              Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
