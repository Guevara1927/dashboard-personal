# Dashboard Personal

Dashboard para agrupar **tareas de trabajo, universidad y actividades
personales**, con agenda, temporizador Pomodoro, biblioteca de recursos y una
wiki de paso a pasos ("Wikiper").

> ¿Primera vez? → sigue **[`PRIMEROS-PASOS.md`](PRIMEROS-PASOS.md)** (guía
> transversal Linux Ubuntu + Windows).
>
> Guías dedicadas:
> [`POSTGRESQL-EN-UBUNTU.md`](POSTGRESQL-EN-UBUNTU.md) (cómo ver y configurar la
> base de datos en Linux) ·
> [`SUBIR-A-GITHUB.md`](SUBIR-A-GITHUB.md) (publicar el proyecto en GitHub).
>
> **Nota:** este proyecto **no usa Docker**. PostgreSQL se instala nativo.

---

## Monorepo

```
apps/api   Backend  — NestJS 11 + Fastify 5 + Prisma 6 + PostgreSQL 17   (:3001)
apps/web   Frontend — Next.js 15 (App Router) + React 19 + Tailwind 4    (:3000)
```

| Carpeta | Contenido |
|---|---|
| `arquitectura/` | `ARQUITECTURA.md` — arquitectura, patrones, seguridad y flujos |
| `logs/` | Bitácora de construcción (`0001…`) |
| `prompts/` | Requisitos originales |
| `stack/` | Guía de stack y seguridad 2026 |

## Puesta en marcha rápida (ya instalado todo)

```bash
pnpm install
cp .env.example .env          # y edita secretos + credenciales de BD
pnpm db:migrate && pnpm db:seed
pnpm dev                      # API + web a la vez
```

- Web: http://localhost:3000
- API + Swagger: http://localhost:3001/docs
- Video de fondo del login: coloca `apps/web/public/media/login-bg.mp4`

## Scripts (raíz)

| Comando | Acción |
|---|---|
| `pnpm dev` | API + frontend en modo desarrollo |
| `pnpm build` | Compila ambos (`apps/web/out` es el estático) |
| `pnpm lint` / `pnpm test` | Linter / tests en todo el monorepo |
| `pnpm db:migrate` / `db:seed` / `db:reset` | Migraciones y datos |
| `pnpm audit` | `pnpm audit --audit-level=high` |

## Roles por defecto

| Rol | Acceso |
|---|---|
| `ADMIN` | **Todos los permisos** (admin principal) |
| `GESTOR` | Todo su contenido; sin gestión de usuarios/roles |
| `ESTUDIANTE` | Tareas, agenda, pomodoro, recursos; wiki solo lectura |
| `INVITADO` | Solo lectura |

Un usuario puede tener **varios roles**. El admin principal se crea en el seed
con `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Convenciones de código

- TypeScript `strict` en las dos apps.
- Backend: un módulo por dominio, patrón **Controller → Service → Prisma**,
  validación con **Zod**, autorización con `@RequirePermissions`.
- Frontend: componentes en `src/components`, datos vía `ky` (`src/lib/api.ts`) y
  hooks `useApi` / `useMutation`.
- Sin `any` sin justificar; sin `@ts-ignore` sin explicación.

## Fuera de alcance (por decisión del proyecto)

- Deploy y Docker.
- Vercel y paquetes de la *blacklist* de `stack/stack.md` (se usa `ky`, no Axios).
