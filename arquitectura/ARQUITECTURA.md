# Arquitectura — Dashboard Personal

> Documento vivo. Última actualización: 2026-08-29.
> Alcance: arquitectura de software, patrones de diseño, modelo de datos,
> seguridad y flujos de trabajo del dashboard.

---

## 1. Visión general

Aplicación web personal para agrupar **tareas de trabajo, universidad y
actividades personales**, con agenda, temporizador Pomodoro, biblioteca de
recursos y una wiki de paso a pasos ("Wikiper").

Monorepo **pnpm** con dos aplicaciones desacopladas:

```
┌────────────────────────┐        HTTPS/JSON        ┌───────────────────────────┐
│  apps/web (Next.js 15)  │  ───────────────────▶   │  apps/api (NestJS 11)      │
│  App Router · React 19  │   Bearer JWT (access)   │  Fastify 5 · REST /api/*   │
│  Zustand · Tailwind 4   │  ◀───────────────────   │  Guards RBAC · Zod         │
│  export estático (SPA)  │                          │  Prisma 6                  │
└────────────────────────┘                          └──────────────┬────────────┘
                                                                   │ SQL
                                                       ┌───────────▼───────────┐
                                                       │  PostgreSQL 17         │
                                                       └────────────────────────┘
                                       Archivos subidos → disco local (STORAGE_DIR)
```

- **Frontend**: `output: 'export'` → no hay servidor Next.js en ejecución. Se
  sirve como estático y toda la lógica corre en el navegador. Beneficio de
  seguridad: se neutralizan los CVE server-side de Next.js (`stack.md` §2).
- **Backend**: API REST bajo el prefijo `/api`, documentada con Swagger en
  `/docs`.
- **Sin Docker ni pipeline de deploy** (prohibición explícita del proyecto).

### Stack (resumen, ver `stack/stack.md` para versiones exactas)

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15.5.x, React 19.2.x, Tailwind 4, Zustand 5, `ky` |
| Backend | NestJS 11, Fastify 5, `@nestjs/jwt`, `@nestjs/throttler`, Helmet |
| Validación | Zod (entrada de API y variables de entorno) |
| ORM / BD | Prisma 6 / PostgreSQL 17 |
| Auth | JWT access + refresh con rotación; Argon2id para hashing |
| Runtime | Node.js 22.22.x · gestor pnpm 10 |

---

## 2. Arquitectura del backend (NestJS)

### 2.1 Organización por módulos de dominio

```
src/
├── main.ts                 arranque, Helmet, CORS, multipart, Swagger, filtro global
├── app.module.ts           composición raíz + APP_GUARD (throttler, jwt, permisos)
├── config/                 carga de .env (Node 22) + validación Zod (env.ts)
├── prisma/                 PrismaService (Global) + PrismaModule
├── common/
│   ├── decorators/         @Public, @RequirePermissions, @CurrentUser
│   ├── guards/             JwtAuthGuard, PermissionsGuard
│   ├── pipes/              ZodValidationPipe
│   ├── filters/            AllExceptionsFilter (normaliza errores)
│   ├── time.ts             utilidades de zona horaria (America/Bogota)
│   └── util.ts             slugify, extractYoutubeId
└── <dominio>/              auth, users, roles, areas, tasks, agenda,
                            pomodoro, resources, wiki, attachments, stats
    ├── *.module.ts
    ├── *.controller.ts     capa HTTP: rutas, permisos, validación
    ├── *.service.ts        capa de negocio: reglas, transacciones, acceso a datos
    └── *.dto.ts            esquemas Zod + tipos inferidos
```

Cada dominio sigue la separación **Controller → Service → Prisma**:

- **Controller**: define rutas, aplica `@RequirePermissions(...)`, valida el
  payload con `ZodValidationPipe`, no contiene lógica.
- **Service**: única fuente de reglas de negocio; todas las consultas están
  *scoping* por `ownerId` (el usuario solo ve y modifica lo suyo).
- **PrismaService**: cliente único (patrón *singleton* vía módulo `@Global`).

### 2.2 Patrones de diseño aplicados

| Patrón | Dónde | Por qué |
|---|---|---|
| **Inyección de dependencias** | Todo NestJS | Testeabilidad, bajo acoplamiento. |
| **Module / Facade** | `*.module.ts` | Encapsula cada dominio y su superficie pública. |
| **Repository (implícito)** | Services sobre Prisma | Aísla el acceso a datos del transporte HTTP. |
| **Guard / Chain of Responsibility** | `JwtAuthGuard` → `PermissionsGuard` | Autenticación y autorización como capas componibles. |
| **Decorator** | `@Public`, `@RequirePermissions`, `@CurrentUser` | Metadatos declarativos por ruta. |
| **Pipe / Strategy** | `ZodValidationPipe` | Validación intercambiable y tipada. |
| **DTO + Schema-first** | `*.dto.ts` con Zod | Una sola definición para validar y tipar. |
| **Exception Filter** | `AllExceptionsFilter` | Formato de error homogéneo `{ statusCode, error, message, details }`. |
| **Singleton** | `PrismaService` (`@Global`) | Un pool de conexiones para toda la app. |
| **Token rotation** | `AuthService.refresh` | Mitiga robo de refresh tokens. |
| **Idempotent seeding** | `prisma/seed.ts` (`upsert`) | Re-ejecutable sin duplicar datos. |

### 2.3 Frontend (Next.js)

- **App Router** con segmentos: `/login`, `/dashboard`, `/dashboard/*`.
- **`SessionGate`**: componente que protege el árbol `/dashboard`, exige token y
  carga el perfil (`/auth/me`) con roles y permisos.
- **Estado global**: `Zustand` con `persist` (localStorage) solo para
  `accessToken`, `refreshToken` y `user`.
- **Capa de datos**: instancia `ky` (`src/lib/api.ts`) con:
  - `beforeRequest`: adjunta `Authorization: Bearer`.
  - `afterResponse`: ante `401`, intenta **un** refresh (deduplicado con una
    promesa compartida) y reintenta; si falla, redirige a `/login`.
- **Componentes**: primitivos (`ui.tsx`), utilidades de dominio (`common.tsx`),
  `LiveClock` (reloj de Cali en vivo). Diseño *mobile-first* con Tailwind.
- **Wikiper**: render de Markdown con `react-markdown` + `remark-gfm` +
  `rehype-sanitize` (sanitizado del HTML resultante).

---

## 3. Modelo de datos (normalización)

Esquema en **3ª Forma Normal**. Ver `apps/api/prisma/schema.prisma`.

### 3.1 Principios aplicados

- **1FN** — sin grupos repetitivos: los "1..5 links de YouTube", los links y
  adjuntos de tareas/agenda/wiki se guardan en **tablas hijas** (`youtube_music_links`,
  `task_links`, `agenda_links`) o **tablas puente** (`task_attachments`,
  `agenda_attachments`, `wiki_attachments`, `resource_tags`), nunca como columnas
  multivaluadas.
- **2FN** — sin dependencias parciales: toda clave primaria compuesta de una
  tabla puente está formada solo por claves foráneas.
- **3FN** — sin dependencias transitivas: catálogos independientes
  (`roles`, `permissions`, `tags`, `areas`, `wiki_categories`, `pomodoro_presets`).
- **Integridad referencial**: `onDelete: Cascade` para hijos que no tienen
  sentido sin su padre; `SetNull` para relaciones opcionales (p. ej. una tarea
  puede quedar sin área).
- **Claves naturales controladas**: `@@unique([ownerId, slug])`,
  `@@unique([ownerId, position])` para los links de música (garantiza orden
  1..5 sin colisiones).

### 3.2 Entidades principales

| Grupo | Tablas |
|---|---|
| Identidad / RBAC | `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `refresh_tokens` |
| Organización | `areas` |
| Productividad | `tasks`, `task_links`, `task_attachments` |
| Agenda | `agenda_events`, `agenda_links`, `agenda_attachments` |
| Pomodoro | `pomodoro_presets`, `pomodoro_sessions`, `youtube_music_links` |
| Recursos | `resources`, `tags`, `resource_tags` |
| Wikiper | `wiki_categories`, `wiki_pages`, `wiki_attachments` |
| Archivos | `attachments` (metadatos; el binario vive en disco) |
| Auditoría | `audit_logs` |

### 3.3 Reglas de negocio no expresables en el esquema

Se aplican en la capa de servicio y se documentan aquí:

1. **Máximo 5 links de música** por usuario (`MusicService.create`).
2. **`Resource`**: si `kind = LINK` ⇒ `url` obligatoria; si `kind = ARCHIVO` ⇒
   `attachmentId` obligatorio y único. Recomendación de *hardening*: añadir el
   `CHECK` correspondiente (script en `apps/api/prisma/sql/constraints.sql`).
3. **Nunca dejar el sistema sin un ADMIN activo** (`UsersService.update/remove`).
4. **Transiciones de estado de tarea** fijan marcas de tiempo
   (`startedAt`, `pausedAt`, `completedAt`) de forma consistente.
5. **Rotación de refresh tokens**: al refrescar se revoca el token usado.

---

## 4. Seguridad

### 4.1 Autenticación

- **Argon2id** para el hash de contraseñas (parámetros por defecto de la
  librería `argon2`).
- **JWT** de dos tokens:
  - *access* (corto, def. 15 min) — se envía en cada petición.
  - *refresh* (largo, def. 14 días) — se guarda **hasheado (SHA-256)** en
    `refresh_tokens`; el token en claro nunca se persiste.
- **Rotación**: cada `POST /auth/refresh` revoca el token anterior y emite uno
  nuevo. Cambiar la contraseña revoca todas las sesiones.
- Comparación de credenciales en tiempo aproximadamente constante (se hashea
  aunque el usuario no exista) para reducir *user enumeration*.

### 4.2 Autorización — RBAC

- **Roles** (`user_roles`, N:M — un usuario puede tener varios): `ADMIN`,
  `GESTOR`, `ESTUDIANTE`, `INVITADO` + roles personalizados.
- **Permisos** con formato `recurso:acción` (`task:create`, `user:delete`, …),
  asignados a roles vía `role_permissions`.
- `PermissionsGuard` exige los permisos declarados con `@RequirePermissions`.
  **El rol `ADMIN` supera cualquier comprobación** (`isAdmin` ⇒ acceso total),
  cumpliendo el requisito de "admin principal con todos los permisos".
- Aislamiento por propietario: además del permiso, cada servicio filtra por
  `ownerId`, de modo que un usuario nunca accede a datos de otro.

### 4.3 Endurecimiento del transporte y la API

| Control | Implementación |
|---|---|
| Cabeceras seguras | `@fastify/helmet` (`stack.md` §3) |
| Rate limiting | `@nestjs/throttler` global (120 req/min) + límites estrictos en `auth/*` (10/min) |
| CORS | Lista blanca desde `CORS_ORIGINS` |
| Validación de entrada | Zod en todos los DTO y en las variables de entorno |
| Límite de payload | 5 MB JSON; subidas ≤ `MAX_UPLOAD_MB` (def. 25 MB) |
| Tipos de archivo | Lista blanca de MIME en `AttachmentsService` |
| Descarga de archivos | Autenticada + *scoping* por `uploaderId`; `Content-Disposition: attachment` |
| Markdown de Wikiper | `rehype-sanitize` en el render |
| Errores | Filtro global: no expone *stack traces* al cliente |
| Auditoría | `audit_logs` registra login, registro y cambios sensibles |

### 4.4 Gestión de secretos

- Todos los secretos en `.env` (no versionado; `.env.example` como plantilla).
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` distintos y de ≥ 24 caracteres
  (validado por Zod al arrancar).
- Recomendación: rotar credenciales de BD y JWT tras el desarrollo
  (checklist `stack.md` §6.10).

### 4.5 Cadena de suministro (dependencias)

Alineado con `stack/stack.md`:

- `.npmrc`: `minimum-release-age=4320` (cooldown de 3 días), `save-exact=true`,
  scripts post-install desactivados.
- `pnpm audit --audit-level=high` en el flujo de trabajo (script `pnpm audit`).
- Sin paquetes de la *blacklist* (Axios malicioso, familia Shai-Hulud, etc.);
  se usa `ky` en lugar de Axios.

> Las secciones de `stack.md` sobre **Docker, Trivy y CI/CD por SHA** quedan
> **documentadas como referencia** pero **no implementadas**, por la prohibición
> de deploy/Docker de este proyecto. Si en el futuro se añade CI, aplicar esas
> salvaguardas.

---

## 5. Flujos de trabajo

### 5.1 Inicio de sesión

```
Usuario → /login (video de fondo)
      → POST /api/auth/login { email, password }
      → API verifica Argon2, emite access+refresh, guarda hash del refresh
      → Frontend guarda tokens (Zustand+persist) → redirige a /dashboard
      → SessionGate: GET /api/auth/me → carga roles/permisos → render
```

### 5.2 Refresh transparente

```
Petición con access expirado → 401
  → ky afterResponse: POST /api/auth/refresh { refreshToken }
     (una sola promesa compartida entre peticiones concurrentes)
  → nuevos tokens → reintento automático de la petición original
  → si el refresh falla → clear() → redirección a /login
```

### 5.3 CRUD genérico (tareas, agenda, recursos, wiki, pomodoro, áreas, usuarios, roles)

```
UI (modal/form) → validación básica en cliente
  → api.<método>('<recurso>', { json }) con Bearer
  → Controller: PermissionsGuard + ZodValidationPipe
  → Service: reglas + scoping por ownerId + transacción Prisma
  → respuesta → toast + recarga de la lista (hook useApi.reload)
```

### 5.4 Pomodoro

```
Elegir preset → ▶ Iniciar
  → POST /api/pomodoro/sessions (status EN_CURSO)
  → temporizador local (fases enfoque/descanso, rondas)
  → ✔ Terminar → PATCH /api/pomodoro/sessions/:id { COMPLETADA, focusSeconds, rounds }
Música: GET/POST/DELETE /api/pomodoro/music (máx. 5) → iframe embed de YouTube
```

### 5.5 Progreso semanal y hora de Cali

- `GET /api/clock` (público) y `GET /api/stats/dashboard` calculan la semana
  **ISO (lunes–domingo) en `America/Bogota`** (`common/time.ts`).
- El frontend muestra un reloj en vivo (`LiveClock`) y una barra de progreso
  = tareas completadas / planificadas en la semana.

### 5.6 Wikiper

```
Autor escribe Markdown en el editor (con vista previa en vivo)
  → POST/PATCH /api/wiki/pages  (slug único por usuario)
Lectura: GET /api/wiki/pages/:slug → render sanitizado con react-markdown
```

### 5.7 Adjuntos

```
Subida: multipart POST /api/attachments → validación MIME + tamaño
        → guardado en STORAGE_DIR con nombre aleatorio + checksum SHA-256
        → fila en `attachments`
Vinculación: se pasa attachmentId al crear/editar tarea, evento, recurso o página
Descarga: GET /api/attachments/:id/download (autenticada)
Borrado: bloqueado si el archivo está referenciado
```

---

## 6. Decisiones y limitaciones conscientes

- **Sin cola de trabajos / Redis**: el Pomodoro se cronometra en el cliente; no
  se necesita persistencia en tiempo real.
- **Almacenamiento de archivos en disco local**: suficiente para uso personal;
  para multiusuario a escala convendría S3/objeto.
- **`output: export`** implica que rutas dinámicas del App Router no se usan
  (Wikiper selecciona página por estado/consulta, no por segmento dinámico).
- **`minimum-release-age`** puede bloquear una versión recién parcheada; es un
  compromiso deliberado seguridad/actualidad.
