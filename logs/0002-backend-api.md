# Log 0002 — Backend (API NestJS + Fastify + Prisma)

**Fecha:** 2026-08-29
**Continúa de:** [0001](0001-inicializacion-y-estructura.md)

## Qué se construyó

### Configuración base
- `apps/api/package.json` con NestJS 11, `@nestjs/platform-fastify`, `@nestjs/jwt`,
  `@nestjs/throttler`, `@nestjs/swagger`, `@fastify/helmet`, `@fastify/multipart`,
  Prisma 6, `argon2`, `zod`.
- `tsconfig.json` en modo `strict`, `nest-cli.json`, ESLint flat config.
- `config/load-dotenv.ts`: carga el `.env` de la raíz del monorepo usando la API
  nativa de Node 22 (`process.loadEnvFile`) antes del bootstrap.
- `config/env.ts`: validación **estricta con Zod** de todas las variables de
  entorno; la API no arranca si algo falta.
- Scripts de Prisma envueltos con `dotenv -e ../../.env --` para que el CLI vea
  el `.env` de la raíz.

### Modelo de datos (`prisma/schema.prisma`)
- 25+ modelos en 3FN. RBAC completo: `User`, `Role`, `Permission`,
  `RolePermission`, `UserRole` (N:M → varios roles por usuario), `RefreshToken`.
- Dominios: `Area`, `Task` (+ `TaskLink`, `TaskAttachment`), `AgendaEvent`
  (+ `AgendaLink`, `AgendaAttachment`), `PomodoroPreset`, `PomodoroSession`,
  `YoutubeMusicLink` (posición única 1..5), `Resource` (+ `Tag`, `ResourceTag`),
  `WikiCategory`, `WikiPage` (+ `WikiAttachment`), `Attachment`, `AuditLog`.
- Enums: `TaskStatus`, `Priority`, `ResourceKind`, `PomodoroStatus`.
- `onDelete` explícito (Cascade / SetNull) en cada relación.

### Seed idempotente (`prisma/seed.ts`)
- Catálogo de permisos generado (`<recurso>:<acción>`) + permisos extra
  (user/role/stats/audit).
- 4 roles del sistema con matriz de permisos: **ADMIN (todos)**, GESTOR,
  ESTUDIANTE, INVITADO (solo lectura).
- Administrador principal desde `ADMIN_EMAIL` / `ADMIN_PASSWORD` con rol ADMIN.
- Áreas base (Trabajo, Universidad, Personal), 3 presets de Pomodoro, tareas y
  una página de Wikiper de ejemplo.

### Núcleo transversal (`common/`)
- `JwtAuthGuard` (global): verifica el access token, carga usuario + roles +
  permisos, rechaza inactivos.
- `PermissionsGuard` (global): exige `@RequirePermissions(...)`; **ADMIN pasa
  siempre**.
- `ZodValidationPipe`: valida el body/query contra el esquema Zod del DTO.
- `AllExceptionsFilter`: respuesta de error homogénea; traduce errores de Prisma
  (P2002 → 409, P2025 → 404).
- `time.ts`: cálculo de semana ISO y "ahora" en `America/Bogota` sin librerías.
- `util.ts`: `slugify`, `extractYoutubeId`.

### Módulos de dominio (Controller → Service → Prisma)
| Módulo | Rutas destacadas |
|---|---|
| `auth` | `register`, `login`, `refresh` (rotación), `logout`, `me`, `change-password` |
| `users` | CRUD + asignación de roles; protección del último ADMIN |
| `roles` | CRUD de roles, `GET /permissions`, edición de la matriz de permisos |
| `areas` | CRUD con slug único por usuario |
| `tasks` | CRUD + filtros + `PATCH :id/status` (marcas de tiempo) + links + adjuntos |
| `agenda` | CRUD por fecha con ocupación, hora, links, adjuntos y tarea relacionada |
| `pomodoro` | presets CRUD, sesiones CRUD, música CRUD (máx. 5, valida YouTube) |
| `resources` | CRUD de links/archivos educativos + etiquetas (upsert de `Tag`) |
| `wiki` | categorías CRUD + páginas CRUD (Markdown, slug único, borradores) |
| `attachments` | subida multipart (MIME allowlist + checksum), descarga autenticada, borrado seguro |
| `stats` | `GET /clock` (público), `GET /stats/dashboard` (agregados + progreso semanal) |

### Seguridad aplicada
- Argon2id, JWT access+refresh con hash SHA-256 del refresh en BD y rotación.
- Helmet, throttler global + estricto en `auth/*`, CORS por lista blanca.
- Swagger en `/docs`.

## Comandos para verificar (los ejecuta el usuario)
```bash
pnpm --filter @dashboard/api run prisma:generate
pnpm db:migrate          # crea las tablas
pnpm db:seed             # roles + admin + datos demo
pnpm dev:api             # http://localhost:3001/api  ·  /docs
pnpm --filter @dashboard/api test
```

## Pendiente
- Frontend (Next.js) consumiendo esta API — ver log 0003.
- Script opcional de `CHECK` constraints para `Resource`.
