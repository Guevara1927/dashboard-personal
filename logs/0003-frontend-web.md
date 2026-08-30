# Log 0003 — Frontend (Next.js 15 App Router)

**Fecha:** 2026-08-29
**Continúa de:** [0002](0002-backend-api.md)

## Qué se construyó

### Configuración
- `apps/web/package.json`: Next 15.5.x, React 19.2, Tailwind 4
  (`@tailwindcss/postcss`), Zustand 5, `ky`, `react-markdown` + `remark-gfm` +
  `rehype-sanitize`, `clsx`.
- `next.config.js`: **`output: 'export'`** (SPA estática, sin servidor Next),
  `images.unoptimized`, carga del `.env` de la raíz vía `process.loadEnvFile`.
- `tsconfig.json` estricto con alias `@/*`; `postcss.config.mjs`; ESLint
  `next/core-web-vitals`.

### Capa de infraestructura
- `store/auth.ts`: Zustand + `persist` (localStorage) con `accessToken`,
  `refreshToken`, `user` y helper `can(permiso)`.
- `lib/api.ts`: instancia `ky` con
  - `beforeRequest` → adjunta `Bearer`,
  - `afterResponse` → ante 401 hace **un** refresh deduplicado y reintenta;
    si falla, redirige a `/login`.
  - `errorMessage()` para mensajes legibles desde errores de la API.
- `lib/time.ts`: reloj/fecha en `America/Bogota`, `todayISODate`, formateadores.
- `hooks/useApi.ts`: `useApi<T>` (GET con loading/error/reload) y `useMutation`.

### Componentes
- `components/toast.tsx`: provider de notificaciones.
- `components/ui.tsx`: `Button`, `Field`, `Modal`, `Badge`, `EmptyState`,
  `ConfirmButton`, `inputCls`.
- `components/common.tsx`: `PageHeader`, `StatCard`, `ProgressBar`,
  `LinksEditor`, `AttachmentPicker` (subida real), `downloadAttachment`.
- `components/live-clock.tsx`: reloj en vivo + barra de progreso de la semana.
- `components/sidebar.tsx`: navegación filtrada por permisos + logout.
- `components/session-gate.tsx`: guarda de sesión para todo `/dashboard`.

### Páginas
| Ruta | Contenido |
|---|---|
| `/login` | **Video de fondo** (`/media/login-bg.mp4|webm`, con degradado de reserva), login y registro, reloj de Cali |
| `/dashboard` | Resumen: KPIs por estado, progreso semanal, tareas por área, **agenda pequeña** (próximos 14 días) |
| `/dashboard/tareas` | CRUD por columnas de estado, filtros, cambio de estado inline, links y adjuntos |
| `/dashboard/agenda` | Vista por mes agrupada por fecha; CRUD con ocupación, hora, descripción, links, adjuntos, tarea relacionada |
| `/dashboard/pomodoro` | Temporizador circular con fases y rondas, selección de preset, **mini-reproductor de YouTube** (1..5 links), historial, CRUD de presets y de música |
| `/dashboard/recursos` | CRUD de links/archivos educativos con etiquetas y filtros |
| `/dashboard/wikiper` | Índice por categoría + lector Markdown sanitizado + editor con vista previa en vivo |
| `/dashboard/areas` | CRUD de áreas (color, icono, descripción) |
| `/dashboard/admin/usuarios` | Alta/edición de usuarios, asignación de **varios roles**, activar/desactivar |
| `/dashboard/admin/roles` | CRUD de roles y edición de la **matriz de permisos** (por grupo) |

### Accesibilidad / calidad
- HTML semántico, `aria-label` en iconos, foco visible, `role="dialog"` en
  modales, `role="progressbar"` en barras.
- Diseño *mobile-first*; tablas dentro de contenedor con `overflow-x`.

## Dónde va el video del login
`apps/web/public/media/login-bg.mp4` (opcionales: `login-bg.webm`,
`login-poster.jpg`). Documentado en `apps/web/public/media/README.md` y en
`PRIMEROS-PASOS.md` §7.

## Comandos
```bash
pnpm dev:web     # http://localhost:3000
pnpm --filter @dashboard/web run build   # genera apps/web/out (estático)
pnpm --filter @dashboard/web test
```

## Pendiente
- Documentación final (README raíz) y cierre — ver log 0004.
