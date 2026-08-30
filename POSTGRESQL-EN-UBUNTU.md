# 🐘 PostgreSQL en Ubuntu — cómo verlo, saber si funciona y ponerle contraseña

> **Aclaración importante:** este proyecto **NO usa Docker**. PostgreSQL se
> instala **nativo** en tu Ubuntu. Lo que mencionaba `stack/stack.md` sobre
> Docker/Trivy es solo material de referencia y **no se implementa** aquí
> (ver `arquitectura/ARQUITECTURA.md` §4.5).

> **Segunda aclaración:** en Linux, PostgreSQL **no tiene "interfaz"** ni abre
> ninguna ventana. Es un **servicio que corre en segundo plano** (un *daemon*).
> "Verlo funcionar" significa **preguntarle al sistema si está activo** y
> **conectarse con un cliente de texto** (`psql`). Si quieres una interfaz
> visual, mira la sección 6.

---

## 1. ¿Está corriendo PostgreSQL?

Ejecuta cualquiera de estos (de más simple a más detallado):

```bash
# ¿El servicio está activo?
systemctl status postgresql
#   → busca "active (exited)" o "active (running)"

# Vista específica de Ubuntu: clústeres, versión, puerto y estado
pg_lsclusters
#   Ver.  Cluster  Port  Status  Owner     Data directory
#   17    main     5432  online  postgres  /var/lib/postgresql/17/main

# ¿Hay algo escuchando en el puerto 5432?
ss -tlnp | grep 5432

# Pregunta directa al servidor (respuesta: "accepting connections")
pg_isready
```

**Interpretación rápida:**

| Resultado | Significa |
|---|---|
| `active` / `online` / `accepting connections` | ✅ Funciona. Pasa al punto 2. |
| `inactive` / `down` / `no response` | ⛔ Está parado → `sudo systemctl start postgresql` |
| `command not found` (`psql`, `pg_lsclusters`) | No está instalado → vuelve a `PRIMEROS-PASOS.md` §3 |

Arrancar / detener / reiniciar y que arranque solo al encender el PC:

```bash
sudo systemctl start   postgresql     # arrancar ahora
sudo systemctl stop    postgresql     # detener
sudo systemctl restart postgresql     # reiniciar
sudo systemctl enable  postgresql     # que arranque en cada inicio de sesión
```

---

## 2. Entrar a administrar (sin contraseña) — autenticación *peer*

Recién instalado, PostgreSQL crea un usuario administrador llamado **`postgres`**
que **no tiene contraseña**… y aun así puedes entrar:

```bash
sudo -u postgres psql
```

Verás el *prompt* `postgres=#`. **Ya estás dentro.**

### ¿Por qué funciona sin contraseña?

Porque te conectaste **por el socket local** del sistema y, por defecto, Ubuntu
usa el método **`peer`**: "si tu usuario de Linux se llama igual que el rol de
PostgreSQL, te dejo pasar sin más". Como `sudo -u postgres` te convierte en el
usuario `postgres` de Linux, entras al rol `postgres` de la base de datos.

Esto **solo aplica a conexiones locales por socket**. Tu aplicación se conecta
por **red (TCP a `localhost:5432`)** y ahí **sí se exige contraseña** (por eso
`DATABASE_URL` lleva `usuario:password`). Los dos casos conviven sin problema.

### Comandos útiles dentro de `psql`

| Comando | Qué hace |
|---|---|
| `\l` | Listar todas las bases de datos |
| `\du` | Listar roles/usuarios y sus permisos |
| `\c dashboard` | Conectarte a la base `dashboard` |
| `\dt` | Listar tablas de la base actual |
| `\conninfo` | Mostrar con qué usuario/base/host estás conectado |
| `\password <rol>` | Asignar/cambiar contraseña de un rol |
| `\q` | Salir |

Las sentencias SQL terminan en `;`. Si el *prompt* muestra `-#` es que falta el
`;` de la línea anterior.

---

## 3. Poner contraseñas y crear la base del proyecto

### 3.1 (Opcional) Contraseña al superusuario `postgres`

No es obligatorio para este proyecto, pero si quieres una:

```bash
sudo -u postgres psql
```
```sql
\password postgres
-- te pide escribir la nueva contraseña dos veces
\q
```

### 3.2 Crear el usuario y la base de datos del dashboard (esto SÍ hace falta)

```bash
sudo -u postgres psql <<'SQL'
CREATE USER dashboard WITH PASSWORD 'dashboard';
CREATE DATABASE dashboard OWNER dashboard;
GRANT ALL PRIVILEGES ON DATABASE dashboard TO dashboard;
SQL
```

Aquí es donde **defines la contraseña** de la aplicación: es el
`'dashboard'` entre comillas. Puedes cambiarlo por algo tuyo; solo recuerda
ponerlo también en `DATABASE_URL` (punto 5).

### 3.3 Cambiar la contraseña más adelante

```bash
sudo -u postgres psql -c "ALTER USER dashboard WITH PASSWORD 'mi-nueva-clave';"
```

### 3.4 Comprobar que quedó bien creado

```bash
sudo -u postgres psql -c "\du"      # ¿aparece el rol "dashboard"?
sudo -u postgres psql -c "\l"       # ¿aparece la base "dashboard"?
```

---

## 4. Probar la conexión *como lo hará la aplicación*

Esto es lo que de verdad te dice si el proyecto podrá conectarse.

```bash
# Forma 1: con la misma cadena que usará la app
psql "postgresql://dashboard:dashboard@localhost:5432/dashboard" -c "\conninfo"

# Forma 2: por partes (te pedirá la contraseña)
psql -h localhost -U dashboard -d dashboard
```

> ⚠️ Fíjate en el `-h localhost`. **Sin `-h`**, `psql -U dashboard` intenta
> entrar por socket local con *peer* y falla, porque no existe un usuario de
> Linux llamado `dashboard`. Con `-h localhost` va por TCP y usa contraseña.

Si ves `You are connected to database "dashboard" as user "dashboard"` →
**todo listo**. Ya puedes:

```bash
cp .env.example .env          # y ajusta DATABASE_URL si cambiaste algo
pnpm db:migrate
pnpm db:seed
```

Y para **ver las tablas del proyecto de forma visual** una vez migrado:

```bash
pnpm --filter @dashboard/api run db:studio
# abre Prisma Studio en http://localhost:5555
```

---

## 5. ¿Qué va en `DATABASE_URL`?

En tu archivo `.env` (raíz del proyecto):

```ini
DATABASE_URL="postgresql://USUARIO:CONTRASEÑA@HOST:PUERTO/BASE?schema=public"
#                          dashboard :dashboard @localhost:5432 /dashboard
```

| Parte | De dónde sale | Valor por defecto |
|---|---|---|
| `USUARIO` | El del `CREATE USER` (3.2) | `dashboard` |
| `CONTRASEÑA` | La del `WITH PASSWORD '...'` (3.2) | `dashboard` |
| `HOST` | Tu propia máquina | `localhost` |
| `PUERTO` | El que muestra `pg_lsclusters` | `5432` |
| `BASE` | El del `CREATE DATABASE` (3.2) | `dashboard` |

Si la contraseña tiene caracteres raros (`@`, `:`, `/`, `#`), hay que
"escaparlos" (URL-encoding). Lo más fácil: usa una contraseña solo con letras y
números.

---

## 6. Si quieres una interfaz gráfica de verdad

Ninguna es obligatoria. En orden de recomendación para este proyecto:

### 6.1 Prisma Studio (ya incluido, cero instalación extra)

```bash
pnpm --filter @dashboard/api run db:studio     # http://localhost:5555
```
Ideal para ver/editar los datos del dashboard. Necesita las tablas creadas
(`pnpm db:migrate` primero).

### 6.2 DBeaver (cliente de escritorio, universal)

```bash
sudo snap install dbeaver-ce
```
Al abrir: **Nueva conexión → PostgreSQL** → Host `localhost`, Port `5432`,
Database `dashboard`, User `dashboard`, Password `dashboard` → *Test Connection*.

### 6.3 pgAdmin 4 (la interfaz "oficial" de PostgreSQL)

```bash
curl -fsS https://www.pgadmin.org/static/packages_pgadmin_org.pub | sudo gpg --dearmor -o /usr/share/keyrings/packages-pgadmin-org.gpg
sudo sh -c 'echo "deb [signed-by=/usr/share/keyrings/packages-pgadmin-org.gpg] https://ftp.postgresql.org/pub/pgadmin/pgadmin4/apt/$(lsb_release -cs) pgadmin4 main" > /etc/apt/sources.list.d/pgadmin4.list'
sudo apt update
sudo apt install -y pgadmin4-desktop
```
Se abre como una aplicación normal desde el menú de Ubuntu.

### 6.4 pgcli (psql mejorado, con autocompletado)

```bash
sudo apt install -y pgcli
pgcli "postgresql://dashboard:dashboard@localhost:5432/dashboard"
```

---

## 7. Problemas típicos en Ubuntu y cómo resolverlos

| Mensaje | Causa | Solución |
|---|---|---|
| `psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory` | El servicio está parado | `sudo systemctl start postgresql` |
| `FATAL: role "dashboard" does not exist` | No creaste el usuario | Repite el punto 3.2 |
| `FATAL: database "dashboard" does not exist` | No creaste la base | Repite el punto 3.2 |
| `FATAL: password authentication failed for user "dashboard"` | Contraseña incorrecta en `.env` | `ALTER USER dashboard WITH PASSWORD '...'` y actualiza `DATABASE_URL` |
| `FATAL: Peer authentication failed for user "dashboard"` | Ejecutaste `psql -U dashboard` **sin `-h localhost`** | Añade `-h localhost` (o cambia `pg_hba.conf`, punto 8) |
| `could not connect to server: Connection refused ... 5432` | No escucha en ese puerto | `pg_lsclusters` para ver el puerto real; ajusta `DATABASE_URL` |
| `permission denied for schema public` (al migrar) | Falta un permiso en PG 15+ | `sudo -u postgres psql -d dashboard -c "GRANT ALL ON SCHEMA public TO dashboard;"` |
| Instalé y sigue diciendo "command not found: psql" | El binario no está en el `PATH` | Cierra y reabre la terminal; o usa la ruta completa `/usr/lib/postgresql/17/bin/psql` |

### Reiniciar "de cero" la base del proyecto (borra datos)

```bash
sudo -u postgres psql <<'SQL'
DROP DATABASE IF EXISTS dashboard;
DROP USER IF EXISTS dashboard;
CREATE USER dashboard WITH PASSWORD 'dashboard';
CREATE DATABASE dashboard OWNER dashboard;
GRANT ALL PRIVILEGES ON DATABASE dashboard TO dashboard;
SQL
pnpm db:migrate && pnpm db:seed
```

---

## 8. (Avanzado) Dónde vive la configuración

En Ubuntu, los archivos **no** están junto a los datos, sino en `/etc`:

```
/etc/postgresql/17/main/postgresql.conf   → configuración del servidor (puerto, memoria, logs…)
/etc/postgresql/17/main/pg_hba.conf       → QUIÉN puede conectarse y CÓMO se autentica
/var/lib/postgresql/17/main/              → los datos reales
/var/log/postgresql/postgresql-17-main.log → registro de errores del servidor
```

`pg_hba.conf` (HBA = *Host-Based Authentication*) se lee de arriba abajo. Cada
línea dice: *tipo de conexión · base · usuario · origen · método*.

```conf
# TYPE  DATABASE  USER  ADDRESS         METHOD
local   all       all                   peer            # socket local → sin contraseña si coincide el nombre
host    all       all   127.0.0.1/32    scram-sha-256   # TCP IPv4 → contraseña cifrada
host    all       all   ::1/128         scram-sha-256   # TCP IPv6 → contraseña cifrada
```

Si cambias este archivo, **recarga** sin cortar conexiones:

```bash
sudo systemctl reload postgresql
```

Ejemplo: para poder hacer `psql -U dashboard` **sin `-h localhost`**, cambiarías
la primera línea `local ... peer` por `local ... scram-sha-256` (te pedirá
contraseña también en local). Normalmente **no hace falta**: usa `-h localhost`.

Ver el log en vivo si algo va mal:

```bash
sudo tail -f /var/log/postgresql/postgresql-17-main.log
```

---

# 📚 Teoría y fundamentos

## RDBMS y modelo cliente–servidor

PostgreSQL es un **RDBMS** (*Relational Database Management System*): un
programa que almacena datos en **tablas** con relaciones entre ellas y responde
consultas en **SQL**.

Funciona como **cliente–servidor**:

- **Servidor** (`postgres`): proceso que corre siempre en segundo plano,
  custodia los datos en disco, gestiona conexiones, transacciones y permisos.
  En Linux es un **servicio/daemon** administrado por *systemd*.
- **Cliente**: cualquier programa que se conecta al servidor para pedirle
  datos. Ejemplos: `psql` (texto), pgAdmin/DBeaver (gráficos), **tu API NestJS
  a través de Prisma**.

Por eso "no hay interfaz": el servidor es headless (sin pantalla) por diseño.
Lo que abres tú es un *cliente*.

## Servicio / daemon y systemd

Un **daemon** es un proceso que vive de fondo sin terminal asociada.
**systemd** lo supervisa: lo arranca al encender (`enable`), lo levanta si se
cae, y te deja consultarlo (`systemctl status`) y ver sus logs
(`journalctl -u postgresql`).

En Ubuntu, `postgresql.service` es en realidad un "envoltorio" que arranca los
**clústeres** concretos (`postgresql@17-main.service`).

## Clúster (empaquetado Debian/Ubuntu)

Un **clúster** de PostgreSQL es *una instancia del servidor*: un directorio de
datos + un puerto + sus procesos. Debian/Ubuntu permiten tener **varios**
(p. ej. uno 16 y uno 17 a la vez) y trae herramientas propias para
gestionarlos:

```bash
pg_lsclusters                       # listar
sudo pg_ctlcluster 17 main start    # arrancar el clúster 17 "main"
sudo pg_createcluster 17 otra       # crear otro
```

Si `pg_lsclusters` muestra el puerto `5433` en lugar de `5432` (típico cuando
hay dos versiones), tu `DATABASE_URL` debe usar ese puerto.

## Roles, usuarios y bases de datos

- **Rol**: en PostgreSQL moderno, "usuario" y "grupo" son lo mismo: un **rol**.
  Un rol con `LOGIN` es lo que llamamos usuario. `CREATE USER x` es un atajo de
  `CREATE ROLE x LOGIN`.
- **Superusuario**: `postgres` es el rol todopoderoso creado en la instalación;
  se salta todas las comprobaciones de permisos.
- **Base de datos**: contenedor lógico de esquemas y tablas. Un servidor aloja
  muchas (`postgres`, `template0`, `template1` y las tuyas).
- **`OWNER`**: el rol dueño de una base puede hacer todo dentro de ella. Por eso
  creamos `dashboard` como `OWNER` de la base `dashboard`.

## Socket Unix vs TCP

Hay dos "puertas" para conectarse al servidor local:

| | Socket Unix | TCP/IP |
|---|---|---|
| Ruta | Un archivo especial (`/var/run/postgresql/.s.PGSQL.5432`) | Dirección + puerto (`localhost:5432`) |
| Uso | Solo en la misma máquina | Local o remoto |
| `psql` | Por defecto si **no** pones `-h` | Si pones `-h localhost` o `-h <ip>` |
| Auth típica en Ubuntu | `peer` (sin contraseña) | `scram-sha-256` (con contraseña) |

Tu aplicación **siempre** usa TCP (`localhost:5432`), por eso necesita
usuario y contraseña reales.

## `pg_hba.conf` y métodos de autenticación

`pg_hba.conf` es la **lista de control de acceso** del servidor. Métodos más
comunes:

| Método | Qué exige |
|---|---|
| `trust` | Nada (¡peligroso!, solo para pruebas locales) |
| `peer` | Que tu usuario del **sistema operativo** coincida con el rol pedido (solo socket local) |
| `ident` | Como `peer` pero para conexiones TCP, consultando un servicio *ident* |
| `md5` | Contraseña con hash MD5 (antiguo) |
| `scram-sha-256` | Contraseña con hash moderno y seguro (recomendado, por defecto en PG 14+) |

## El puerto 5432

Es el puerto **por convención** de PostgreSQL (como 3306 es el de MySQL o 80 el
de HTTP). Se puede cambiar en `postgresql.conf`, pero casi nadie lo hace salvo
por conflictos entre versiones.

## Cómo encaja en este proyecto

```
tu API (NestJS)                       PostgreSQL (servicio en Ubuntu)
   │                                        │
   │  Prisma abre conexiones TCP            │
   ├───────────────────────────────────────►│  localhost:5432
   │  DATABASE_URL=postgresql://            │  base "dashboard", rol "dashboard"
   │     dashboard:dashboard@localhost/...  │  (autenticación scram-sha-256)
   │                                        │
   │  pnpm db:migrate → crea las tablas     │
   │  pnpm db:seed    → inserta roles+admin │
   │  db:studio       → GUI web en :5555    │
```

`sudo -u postgres psql` lo usas **tú, como administrador**, para preparar el
terreno (crear el rol y la base). La **aplicación nunca usa `postgres`**: usa el
rol `dashboard` con permisos limitados a su propia base — buena práctica de
mínimos privilegios.

---

## Chuleta final (copiar y pegar)

```bash
# 1. ¿Vive?
pg_lsclusters && pg_isready

# 2. Crear rol + base (define aquí la contraseña de la app)
sudo -u postgres psql <<'SQL'
CREATE USER dashboard WITH PASSWORD 'dashboard';
CREATE DATABASE dashboard OWNER dashboard;
GRANT ALL PRIVILEGES ON DATABASE dashboard TO dashboard;
SQL

# 3. Probar como la app
psql "postgresql://dashboard:dashboard@localhost:5432/dashboard" -c "\conninfo"

# 4. Poner en marcha el proyecto
cp .env.example .env
pnpm db:migrate && pnpm db:seed

# 5. Ver los datos con interfaz
pnpm --filter @dashboard/api run db:studio
```
