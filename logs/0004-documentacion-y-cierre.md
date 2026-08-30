# Log 0004 — Documentación y cierre de la primera entrega

**Fecha:** 2026-08-29
**Continúa de:** [0003](0003-frontend-web.md)

## Documentación producida

| Archivo | Propósito |
|---|---|
| `PRIMEROS-PASOS.md` (raíz) | Guía transversal Linux Ubuntu + Windows: instalar Node 22.22.3 (nvm / nvm-windows), pnpm 10 (corepack), PostgreSQL 17, dependencias, `.env`, migraciones, dónde va el video del login, comandos del día a día y solución de problemas. |
| `README.md` (raíz) | Visión general del monorepo, scripts, roles, convenciones. |
| `arquitectura/ARQUITECTURA.md` | Arquitectura, patrones de diseño, modelo de datos y normalización (3FN), seguridad y flujos de trabajo. |
| `logs/0001…0004` | Bitácora de construcción paso a paso. |
| `apps/web/public/media/README.md` | Especificación del video de fondo del login. |
| `apps/api/prisma/sql/constraints.sql` | `CHECK` opcionales de endurecimiento. |

## Requisitos del prompt — trazabilidad

| Requisito | Dónde quedó resuelto |
|---|---|
| 1. Login con video de fondo | `apps/web/src/app/login/page.tsx`; video en `apps/web/public/media/login-bg.mp4` |
| 2. Dashboard: actividades (hechas/faltantes/en pausa), barra de progreso semanal, hora de Cali | `apps/web/src/app/dashboard/page.tsx`, `components/live-clock.tsx`, `api: /stats/dashboard` y `/clock` |
| 3. Pomodoro con cronómetros + 1..5 links de YouTube reproducibles en ventana pequeña | `apps/web/src/app/dashboard/pomodoro/page.tsx`; `api: /pomodoro/*` (presets, sessions, music) |
| 4. Links y archivos educativos | `apps/web/src/app/dashboard/recursos/page.tsx`; `api: /resources`, `/attachments` |
| 5. CRUD en todo | Controladores REST por dominio + páginas con crear/editar/eliminar |
| 6. Agenda pequeña con fecha, ocupación, descripción, hora, links/archivos, tareas relacionadas | `apps/web/src/app/dashboard/agenda/page.tsx`; `api: /agenda` |
| 7. Wikiper (wiki de markdowns legibles) | `apps/web/src/app/dashboard/wikiper/page.tsx` con `react-markdown` + `rehype-sanitize`; `api: /wiki/*` |
| 8. Markdown de primeros pasos en la raíz, transversal Linux/Windows | `PRIMEROS-PASOS.md` |
| Límite 1. Sin deploy ni Docker | No se creó ningún artefacto de deploy/Docker |
| Límite 2. Normalización y buenas prácticas en la BD | Esquema 3FN, ver `ARQUITECTURA.md` §3 y comentarios en `schema.prisma` |
| Límite 3. Documentar pasos en `logs/` | Este directorio |
| Límite 4. Markdown de arquitectura | `arquitectura/ARQUITECTURA.md` |
| Límite 5. Varios roles; admin principal con todos los permisos | RBAC (`user_roles` N:M); `PermissionsGuard` da acceso total al rol ADMIN; seed crea el admin |

## Estado

- Código completo de API y frontend escrito. **Falta que el usuario ejecute la
  instalación** (no había Node/pnpm/Postgres en el entorno de generación).
- Primer arranque: seguir `PRIMEROS-PASOS.md` de principio a fin.

## Siguientes pasos sugeridos (post-instalación)

1. `pnpm install` → `pnpm audit --audit-level=high` (verificar sin hallazgos).
2. `pnpm db:migrate` → `pnpm db:seed`.
3. (Opcional) `psql "$DATABASE_URL" -f apps/api/prisma/sql/constraints.sql`.
4. `pnpm dev` y validar login → dashboard.
5. Colocar el video del login.
6. Ejecutar `pnpm test` en ambas apps.
7. Ampliar cobertura de tests de servicios (auth, tasks, permisos) antes de
   considerar la entrega cerrada (checklist `stack.md` §6).
