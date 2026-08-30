'use client';

import { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { api } from '@/lib/api';
import { useApi, useMutation } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { useToast } from '@/components/toast';
import { PageHeader } from '@/components/common';
import { Button, EmptyState, Field, Modal, inputCls } from '@/components/ui';
import { formatDate } from '@/lib/time';
import type { WikiCategory, WikiPage, WikiPageSummary } from '@/lib/types';

export default function WikiperPage() {
  const { can } = useAuth();
  const { push } = useToast();
  const { data: cats, reload: reloadCats } = useApi<WikiCategory[]>('/wiki/categories');
  const [search, setSearch] = useState('');
  const listQuery = useMemo(() => {
    const p = new URLSearchParams({ includeDrafts: 'true' });
    if (search) p.set('search', search);
    return p.toString();
  }, [search]);
  const { data: pages, reload: reloadPages } = useApi<WikiPageSummary[]>(`/wiki/pages?${listQuery}`, [listQuery]);
  const { run, busy } = useMutation();

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const { data: page, reload: reloadPage } = useApi<WikiPage>(
    selectedSlug ? `/wiki/pages/${selectedSlug}` : null,
    [selectedSlug],
  );

  useEffect(() => {
    if (!selectedSlug && pages && pages.length > 0) setSelectedSlug(pages[0].slug);
  }, [pages, selectedSlug]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<WikiPage | null>(null);
  const [form, setForm] = useState({ title: '', summary: '', contentMarkdown: '', categoryId: '', isPublished: true });

  const openNew = () => {
    setEditing(null);
    setForm({ title: '', summary: '', contentMarkdown: '# Nuevo paso a paso\n\n1. …\n', categoryId: '', isPublished: true });
    setEditorOpen(true);
  };
  const openEdit = () => {
    if (!page) return;
    setEditing(page);
    setForm({
      title: page.title,
      summary: page.summary ?? '',
      contentMarkdown: page.contentMarkdown,
      categoryId: page.categoryId ?? '',
      isPublished: page.isPublished,
    });
    setEditorOpen(true);
  };

  const save = async () => {
    const body = { ...form, categoryId: form.categoryId || null };
    const res = await run(() =>
      editing
        ? api.patch(`wiki/pages/${editing.id}`, { json: body }).json<WikiPage>()
        : api.post('wiki/pages', { json: body }).json<WikiPage>(),
    );
    if (res.ok) {
      push('success', editing ? 'Página actualizada' : 'Página creada');
      setEditorOpen(false);
      reloadPages();
      setSelectedSlug(res.data.slug);
      if (editing) reloadPage();
    } else push('error', res.error);
  };

  const remove = async () => {
    if (!page || !window.confirm(`¿Eliminar "${page.title}"?`)) return;
    const res = await run(() => api.delete(`wiki/pages/${page.id}`).json());
    if (res.ok) {
      setSelectedSlug(null);
      reloadPages();
    } else push('error', res.error);
  };

  const addCategory = async () => {
    const name = window.prompt('Nombre de la categoría');
    if (!name) return;
    const res = await run(() => api.post('wiki/categories', { json: { name } }).json());
    if (res.ok) reloadCats();
    else push('error', res.error);
  };

  return (
    <div>
      <PageHeader
        title="Wikiper"
        subtitle="Tu wiki de paso a pasos en Markdown"
        action={can('wiki:create') && <Button onClick={openNew}>+ Nueva página</Button>}
      />

      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <input
            className={inputCls + ' mb-2 w-full'}
            placeholder="Buscar…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {can('wiki:create') && (
            <button className="mb-2 text-xs text-brand-600 hover:underline" onClick={addCategory}>
              + categoría
            </button>
          )}
          {!pages || pages.length === 0 ? (
            <EmptyState text="Sin páginas" />
          ) : (
            <nav className="space-y-3">
              {groupByCategory(pages, cats ?? []).map((g) => (
                <div key={g.id}>
                  <p className="px-1 text-xs font-semibold uppercase text-slate-400">{g.name}</p>
                  {g.pages.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedSlug(p.slug)}
                      className={
                        'block w-full truncate rounded px-2 py-1.5 text-left text-sm ' +
                        (selectedSlug === p.slug ? 'bg-brand-50 text-brand-700 dark:bg-slate-800' : 'hover:bg-slate-100 dark:hover:bg-slate-800')
                      }
                    >
                      {p.title} {!p.isPublished && <span className="text-xs text-amber-500">(borrador)</span>}
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          )}
        </div>

        <article className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          {!page ? (
            <EmptyState text="Selecciona o crea una página" />
          ) : (
            <>
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-bold">{page.title}</h1>
                  <p className="text-xs text-slate-400">Actualizada {formatDate(page.updatedAt, true)}</p>
                </div>
                <div className="flex gap-2">
                  {can('wiki:update') && (
                    <Button variant="subtle" onClick={openEdit}>
                      Editar
                    </Button>
                  )}
                  {can('wiki:delete') && (
                    <Button variant="danger" onClick={remove}>
                      Eliminar
                    </Button>
                  )}
                </div>
              </div>
              <div className="prose-wiki max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                  {page.contentMarkdown}
                </ReactMarkdown>
              </div>
            </>
          )}
        </article>
      </div>

      <Modal open={editorOpen} title={editing ? 'Editar página' : 'Nueva página'} onClose={() => setEditorOpen(false)} wide>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Título">
              <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Categoría">
              <select className={inputCls} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Sin categoría</option>
                {cats?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Resumen">
            <input className={inputCls} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </Field>
          <div className="grid gap-3 lg:grid-cols-2">
            <Field label="Markdown">
              <textarea
                className={inputCls + ' font-mono text-xs'}
                rows={16}
                value={form.contentMarkdown}
                onChange={(e) => setForm({ ...form, contentMarkdown: e.target.value })}
              />
            </Field>
            <div>
              <p className="mb-1 text-sm font-medium">Vista previa</p>
              <div className="prose-wiki max-h-96 overflow-y-auto rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                  {form.contentMarkdown}
                </ReactMarkdown>
              </div>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
            Publicada (visible fuera de borradores)
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditorOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={busy || !form.title || !form.contentMarkdown}>
              Guardar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function groupByCategory(pages: WikiPageSummary[], cats: WikiCategory[]) {
  const groups: { id: string; name: string; pages: WikiPageSummary[] }[] = cats.map((c) => ({
    id: c.id,
    name: c.name,
    pages: [],
  }));
  groups.push({ id: '__none', name: 'Sin categoría', pages: [] });
  for (const p of pages) {
    const g = groups.find((x) => x.id === (p.category?.id ?? '__none')) ?? groups[groups.length - 1];
    g.pages.push(p);
  }
  return groups.filter((g) => g.pages.length > 0);
}
