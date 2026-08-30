# 🚀 Primeros pasos — Dashboard Personal

Guía **transversal (Linux Ubuntu y Windows 10/11)** para poner en marcha el dashboard
la primera vez que lo abres. Sigue los bloques en orden.

> No hay pasos de *deploy* ni Docker. Todo corre en tu máquina.

---

## 0. Resumen de lo que necesitas

| Herramienta | Versión objetivo | Para qué |
|---|---|---|
| **Node.js** | `22.22.3` LTS (o superior 22.x parcheada) | Ejecutar API y frontend |
| **pnpm** | `10.x` | Gestor de paquetes (obligatorio, no usar npm/yarn) |
| **PostgreSQL** | `17.x` | Base de datos |
| **Git** | cualquiera reciente | Control de versiones (opcional para correr, recomendable) |

El proyecto es un **monorepo pnpm** con dos aplicaciones:

```
apps/api   → Backend  NestJS 11 + Fastify 5 + Prisma 6   (puerto 3001)
apps/web   → Frontend Next.js 15 (App Router) + React 19  (puerto 3000)
```

---

## 1. Instalar Node.js 22.22.3

### Linux (Ubuntu)

Usa **nvm** (permite fijar versión exacta sin tocar el sistema):

```bash
# 1. Instalar nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# Cierra y reabre la terminal, o:
export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh"

# 2. Instalar y activar Node 22.22.3
nvm install 22.22.3
nvm use 22.22.3
nvm alias default 22.22.3

# 3. Verificar
node -v   # debe imprimir v22.22.3
```

### Windows (10/11)

Opción recomendada — **nvm-windows**:

```powershell
# 1. Instalar nvm-windows con winget
winget install CoreyButler.NVMforWindows

# Cierra y reabre PowerShell, luego:
nvm install 22.22.3
nvm use 22.22.3

# 2. Verificar
node -v   # v22.22.3
```

> Alternativa sin nvm: descarga el instalador `.msi` de https://nodejs.org (rama 22.x)
> e instálalo con "Next → Next → Finish".

---

## 2. Instalar pnpm 10

`corepack` viene con Node y es la forma oficial:

### Linux y Windows (igual)

```bash
corepack enable
corepack prepare pnpm@latest-10 --activate

pnpm -v   # debe imprimir 10.x
```

> Si `corepack` da problemas en Windows: `npm install -g pnpm@10` y reabre la terminal.

---

## 3. Instalar PostgreSQL 17

> **Este proyecto no usa Docker.** PostgreSQL se instala nativo en tu sistema.
> En Linux **no tiene ninguna interfaz gráfica**: es un servicio en segundo
> plano. Si no sabes cómo comprobar que funciona, ver qué está pasando o
> asignar la contraseña, lee **[`POSTGRESQL-EN-UBUNTU.md`](POSTGRESQL-EN-UBUNTU.md)**
> (guía dedicada, con teoría y solución de problemas).

### Linux (Ubuntu)

```bash
# Repositorio oficial de PostgreSQL (para asegurar la 17)
sudo apt update && sudo apt install -y curl ca-certificates
sudo install -d /usr/share/postgresql-common/pgdg
sudo curl -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc \
  --fail https://www.postgresql.org/media/keys/ACCC4CF8.asc
echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] \
https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" \
  | sudo tee /etc/apt/sources.list.d/pgdg.list
sudo apt update
sudo apt install -y postgresql-17

sudo systemctl enable --now postgresql
```

Crear la base de datos y el usuario del proyecto:

```bash
sudo -u postgres psql <<'SQL'
CREATE USER dashboard WITH PASSWORD 'dashboard';
CREATE DATABASE dashboard OWNER dashboard;
GRANT ALL PRIVILEGES ON DATABASE dashboard TO dashboard;
SQL
```

> `sudo -u postgres psql` entra **sin contraseña** (autenticación *peer* por
> socket local). La contraseña que defines arriba (`'dashboard'`) es la que
> usará la aplicación por red. Explicación completa en `POSTGRESQL-EN-UBUNTU.md`.

**Comprobar que quedó bien** (debe decir *"connected to database dashboard as
user dashboard"*):

```bash
psql "postgresql://dashboard:dashboard@localhost:5432/dashboard" -c "\conninfo"
```

### Windows (10/11)

```powershell
# Instalador EDB (incluye pgAdmin). Elige la versión 17.x
winget install PostgreSQL.PostgreSQL.17
```

Durante la instalación define la contraseña del superusuario `postgres`.
Luego, abre **SQL Shell (psql)** o pgAdmin y ejecuta:

```sql
CREATE USER dashboard WITH PASSWORD 'dashboard';
CREATE DATABASE dashboard OWNER dashboard;
GRANT ALL PRIVILEGES ON DATABASE dashboard TO dashboard;
```

> Puedes usar otro usuario/clave/nombre; solo refleja el cambio en `DATABASE_URL` (paso 5).

---

## 4. Obtener el proyecto e instalar dependencias

Desde la carpeta raíz del proyecto (la que contiene `pnpm-workspace.yaml`):

```bash
# Linux y Windows
pnpm install
```

Esto instala dependencias de `apps/api` y `apps/web`.
El archivo `.npmrc` aplica un **cooldown de 3 días** sobre versiones recién publicadas
(defensa anti-supply-chain, ver `stack/stack.md`).

Auditoría de seguridad (debe salir sin hallazgos críticos/altos):

```bash
pnpm audit --audit-level=high
```

---

## 5. Configurar variables de entorno

```bash
# Linux/macOS
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Edita `.env` y ajusta como mínimo:

- `DATABASE_URL` — si cambiaste usuario/clave/host/puerto de Postgres.
- `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` — pon secretos largos y aleatorios:
  - Linux/macOS: `openssl rand -hex 48`
  - Windows PS: `-join ((1..48) | % { '{0:x2}' -f (Get-Random -Max 256) })`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — credenciales del administrador principal.

> El mismo `.env` de la raíz es leído por la API y por el frontend.

---

## 6. Crear el esquema de base de datos y datos iniciales

```bash
# Genera el cliente Prisma, crea las tablas y siembra roles + admin + datos demo
pnpm db:migrate
pnpm db:seed
```

> La **primera vez**, `pnpm db:migrate` te pedirá un nombre para la migración
> inicial: escribe `init` y pulsa Enter.

(Opcional, endurecimiento) Añade restricciones `CHECK` extra a la base de datos:

```bash
# Linux/macOS
psql "$DATABASE_URL" -f apps/api/prisma/sql/constraints.sql
# Windows PowerShell
psql $env:DATABASE_URL -f apps/api/prisma/sql/constraints.sql
```

`db:seed` crea:

- Roles: `ADMIN`, `GESTOR`, `ESTUDIANTE`, `INVITADO` con sus permisos.
- El **administrador principal** (todos los permisos) usando `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- Áreas base: `Trabajo`, `Universidad`, `Personal`.
- Presets de Pomodoro (15/25/50 min) y datos de ejemplo.

---

## 7. Colocar el video de fondo del login

La pantalla de login reproduce un video en bucle de fondo.

👉 **Coloca tu archivo aquí:**

```
apps/web/public/media/login-bg.mp4
```

Opcionales (mejoran carga y accesibilidad):

- `apps/web/public/media/login-bg.webm`  — versión más liviana (se usa primero si existe).
- `apps/web/public/media/login-poster.jpg` — imagen mostrada mientras carga el video.

Recomendado: video **≤ 6 MB**, 1920×1080, sin audio, 10–20 s en loop.
Si no colocas ningún archivo, el login muestra un degradado animado de reserva (no se rompe).

---

## 8. Levantar el proyecto en desarrollo

```bash
# Desde la raíz: arranca API (3001) y web (3000) a la vez
pnpm dev
```

O por separado en dos terminales:

```bash
pnpm dev:api    # http://localhost:3001  (Swagger en /docs)
pnpm dev:web    # http://localhost:3000
```

Abre **http://localhost:3000**, inicia sesión con el admin del paso 5 y listo.

---

## 9. Comandos útiles del día a día

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Levanta API + frontend |
| `pnpm build` | Compila ambos para producción local |
| `pnpm lint` | ESLint en todo el monorepo |
| `pnpm test` | Tests unitarios/integración |
| `pnpm db:migrate` | Aplica migraciones Prisma pendientes |
| `pnpm db:seed` | Re-siembra datos base |
| `pnpm db:reset` | **Borra** la BD y la recrea desde cero + seed |
| `pnpm --filter @dashboard/api prisma studio` | Explorador visual de la BD |
| `pnpm audit --audit-level=high` | Auditoría de seguridad de dependencias |

---

## 10. Solución de problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `ECONNREFUSED ...:5432` | Postgres no está corriendo | Linux: `sudo systemctl start postgresql` · Windows: inicia el servicio "postgresql-x64-17" |
| `P1000 auth failed` en Prisma | Usuario/clave incorrectos en `DATABASE_URL` | Revisa `.env` y el paso 3 |
| `pnpm: command not found` | corepack no activado | Repite el paso 2 y reabre la terminal |
| Puerto 3000/3001 ocupado | Otro proceso usa el puerto | Cambia `API_PORT` / usa `pnpm dev:web -- -p 3002` |
| Login sin video | Falta el archivo | Coloca `apps/web/public/media/login-bg.mp4` (paso 7) |
| `pnpm install` bloquea una versión nueva | Cooldown de `.npmrc` (`minimum-release-age`) | Es intencional; espera o baja el valor temporalmente |

---

## 11. Requisitos de hardware orientativos

- 8 GB RAM (funciona con 4 GB, más lento).
- ~2 GB de disco para `node_modules` + Postgres.
- Node y Postgres pueden convivir sin Docker.

Cuando todo lo anterior esté hecho, no necesitas repetir nada: solo `pnpm dev`.
