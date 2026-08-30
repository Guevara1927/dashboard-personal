# Log 0001 — Inicialización y estructura del monorepo

**Fecha:** 2026-08-29
**Autor:** asistentetic@yawacali.com (asistido por Claude Code)

## Objetivo de esta sesión

Arrancar el proyecto "Dashboard Personal" según `prompts/PromptDash.md` con el stack
definido en `stack/stack.md`.

## Decisiones tomadas

1. **Monorepo con pnpm workspaces** (`pnpm-workspace.yaml`) con dos apps:
   - `apps/api` — NestJS 11 + Fastify 5 + Prisma 6 + PostgreSQL 17.
   - `apps/web` — Next.js 15 (App Router) + React 19 + Tailwind 4 + Zustand 5.
   - Cliente HTTP: `ky` (Axios está en blacklist por política, `stack.md` §4).
2. **Sin deploy ni Docker** (prohibición #1 del prompt). No se crea Dockerfile,
   docker-compose, ni configuración de Vercel/Railway/Cloudflare.
   > La sección §2/§3 de `stack.md` sobre Docker/Trivy/CI se documenta en
   > `arquitectura/ARQUITECTURA.md` como referencia futura, pero no se implementa.
3. **Next.js en modo `output: 'export'`** (estático). El frontend es una SPA que
   consume la API por HTTP. Ventaja de seguridad: no hay servidor Next.js en runtime
   (neutraliza CVEs server-side de Next), alineado con `stack.md` §2.
4. **Cooldown anti-supply-chain** en `.npmrc`: `minimum-release-age=4320` (3 días),
   `save-exact=true`, scripts post-install desactivados.
5. **Zona horaria de negocio:** `America/Bogota` (Cali, Colombia) vía variable
   `APP_TIMEZONE` / `NEXT_PUBLIC_APP_TIMEZONE`.

## Archivos creados en esta sesión

| Archivo | Propósito |
|---|---|
| `pnpm-workspace.yaml` | Define el workspace (`apps/*`) |
| `package.json` (raíz) | Scripts orquestadores (`dev`, `build`, `db:*`, `audit`) |
| `.npmrc` | Política de seguridad de dependencias (cooldown, pinning) |
| `.gitignore` | Exclusiones (node_modules, .env, uploads, builds) |
| `.env.example` | Plantilla de variables de entorno (BD, JWT, storage, admin) |
| `PRIMEROS-PASOS.md` | Guía de instalación transversal Linux Ubuntu + Windows |

## Estructura objetivo del repositorio

```
.
├── PRIMEROS-PASOS.md
├── README.md
├── package.json / pnpm-workspace.yaml / .npmrc / .env.example
├── apps/
│   ├── api/   (backend)
│   └── web/   (frontend)
├── arquitectura/   → ARQUITECTURA.md
├── logs/           → 0001..N (este directorio)
├── prompts/        → PromptDash.md (dado)
└── stack/          → stack.md (dado)
```

## Pendiente para el siguiente log

- Esquema Prisma normalizado (3FN) con RBAC (roles + permisos).
- Módulos NestJS: auth, users, roles, areas, tasks, agenda, pomodoro, resources, wiki, attachments, stats.
- Frontend: login con video, dashboard, y páginas CRUD.
