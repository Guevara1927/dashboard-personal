# 📤 Subir este proyecto a GitHub — guía paso a paso

Guía **amigable y puntual** para publicar el Dashboard en GitHub.
Cubre **Windows y Linux (Ubuntu)** y dos caminos:

- **Camino A — Terminal** (recomendado para un proyecto de código como este).
- **Camino B — Interfaz web** (sin terminal, útil para cambios sueltos).

Al final hay una sección de **teoría y fundamentos** de cada concepto.

---

## TL;DR (resumen ultra rápido)

```bash
# 1. Instala Git y configúrate (una sola vez)
git config --global user.name  "Tu Nombre"
git config --global user.email "tu-correo@ejemplo.com"

# 2. En la raíz del proyecto (donde está pnpm-workspace.yaml)
git init
git add .
git commit -m "chore: primer commit del dashboard"

# 3. Crea el repositorio VACÍO en github.com (sin README, sin .gitignore)

# 4. Conéctalo y sube
git branch -M main
git remote add origin https://github.com/TU_USUARIO/dashboard-personal.git
git push -u origin main
```

> ⚠️ **Antes de nada:** este proyecto ya tiene un `.gitignore` que **excluye
> `.env`, `node_modules/` y los archivos subidos**. Nunca subas el archivo
> `.env` real (tiene secretos). El `.env.example` sí se sube.

---

## 0. Preparación (común a los dos caminos)

### 0.1 Instalar Git

**Windows:**

```powershell
winget install Git.Git
```

Cierra y reabre la terminal. Verifica:

```powershell
git --version
```

> Alternativa: descarga el instalador de https://git-scm.com/download/win
> (deja las opciones por defecto).

**Linux (Ubuntu):**

```bash
sudo apt update && sudo apt install -y git
git --version
```

### 0.2 Presentarte ante Git (solo la primera vez en tu equipo)

Git firma cada cambio con tu nombre y correo. Usa el **mismo correo de tu
cuenta de GitHub** (o el correo *noreply* que GitHub te da en
`Settings → Emails`).

```bash
git config --global user.name  "Tu Nombre"
git config --global user.email "tu-correo@ejemplo.com"

# Que la rama inicial se llame "main" (estándar actual)
git config --global init.defaultBranch main

# Comprobar
git config --global --list
```

### 0.3 Crear tu cuenta de GitHub

Si aún no la tienes: https://github.com/signup (gratis).

---

## Camino A — Con terminal (recomendado)

### Paso A1 · Abrir la terminal en la carpeta del proyecto

- **Windows:** abre la carpeta `Proyectos Web` en el Explorador → clic derecho →
  **"Abrir en Terminal"** (o *Git Bash*).
- **Linux:** abre *Archivos*, entra a la carpeta → clic derecho →
  **"Abrir en una terminal"**.

Confirma que estás en el sitio correcto (debes ver `pnpm-workspace.yaml`):

```bash
# Windows PowerShell
dir
# Linux / Git Bash
ls
```

### Paso A2 · Inicializar el repositorio local

```bash
git init
```

Esto crea una carpeta oculta `.git/` donde Git guardará todo el historial.
**Solo se hace una vez por proyecto.**

### Paso A3 · Revisar qué se va a subir

```bash
git status
```

Verás la lista de archivos "sin seguimiento" (*untracked*).
**Verifica que NO aparezca `.env` ni `node_modules/`.**
Si aparecen, es que falta el `.gitignore` (este proyecto ya lo trae en la raíz).

### Paso A4 · Preparar y confirmar el primer commit

```bash
# "Añade" todos los archivos al área de preparación (staging)
git add .

# Crea el commit (una foto del proyecto en este momento)
git commit -m "chore: primer commit del dashboard personal"
```

> El texto tras `-m` es el **mensaje de commit**. Describe *qué* cambiaste.
> Convención útil: `tipo: descripción` → `feat:`, `fix:`, `docs:`, `chore:`…

### Paso A5 · Crear el repositorio en GitHub (interfaz web)

1. Entra a https://github.com → botón **"New"** (o https://github.com/new).
2. **Repository name:** `dashboard-personal` (o el que prefieras).
3. **Description:** opcional.
4. **Public / Private:** elige *Private* si no quieres que sea visible.
5. **MUY IMPORTANTE:** **NO marques** "Add a README", "Add .gitignore" ni
   "Choose a license". El repo debe quedar **vacío** para no chocar con tu
   commit local.
6. Botón **"Create repository"**.

GitHub te mostrará una página con comandos. Usa los de la sección
**"…or push an existing repository from the command line"**.

### Paso A6 · Conectar tu repo local con GitHub y subir

```bash
# Renombra tu rama actual a "main" (por si acaso)
git branch -M main

# Enlaza el repositorio remoto (cambia TU_USUARIO y el nombre)
git remote add origin https://github.com/TU_USUARIO/dashboard-personal.git

# Sube tu rama main y deja "origin/main" como su rastreo por defecto
git push -u origin main
```

### Paso A7 · Autenticación (te la pide en el primer `push`)

GitHub **ya no acepta tu contraseña normal** por HTTPS. Tienes 3 opciones:

#### Opción 1 — GitHub CLI (la más fácil)

**Windows:** `winget install GitHub.cli`
**Linux:** `sudo apt install gh` *(o ver https://cli.github.com)*

```bash
gh auth login
# Elige: GitHub.com → HTTPS → "Login with a web browser"
# Copia el código, pégalo en el navegador, autoriza.
```

Después, `git push` funciona sin pedir nada más.

#### Opción 2 — Token de Acceso Personal (PAT) por HTTPS

1. GitHub → **Settings → Developer settings → Personal access tokens →
   Tokens (classic)** → **Generate new token (classic)**.
2. Marca el permiso **`repo`**. Pon una caducidad (p. ej. 90 días).
3. Copia el token (empieza por `ghp_…`). **Solo se muestra una vez.**
4. Cuando `git push` pida:
   - **Username:** tu usuario de GitHub.
   - **Password:** pega el **token** (no tu contraseña).

Para no repetirlo cada vez:

```bash
# Windows (guarda credenciales en el Administrador de Windows)
git config --global credential.helper manager

# Linux (guarda en memoria 1 hora; usa "store" para permanente en texto plano)
git config --global credential.helper "cache --timeout=3600"
```

#### Opción 3 — Llave SSH (cómoda a largo plazo)

```bash
# 1. Generar la llave (pulsa Enter en todo; puedes poner passphrase)
ssh-keygen -t ed25519 -C "tu-correo@ejemplo.com"

# 2. Mostrar la llave PÚBLICA y copiarla
#    Windows PowerShell:
type $env:USERPROFILE\.ssh\id_ed25519.pub
#    Linux / Git Bash:
cat ~/.ssh/id_ed25519.pub
```

3. GitHub → **Settings → SSH and GPG keys → New SSH key** → pega la llave
   **pública** → guarda.
4. Usa la URL SSH del remoto en lugar de la HTTPS:

```bash
git remote set-url origin git@github.com:TU_USUARIO/dashboard-personal.git
ssh -T git@github.com     # prueba: debe saludarte con tu usuario
git push -u origin main
```

### Paso A8 · Verificar

Abre `https://github.com/TU_USUARIO/dashboard-personal` en el navegador.
Deberías ver todos los archivos y tu mensaje de commit.

### Paso A9 · El día a día (después del primer push)

```bash
git status                       # ¿qué cambié?
git add .                        # preparo los cambios
git commit -m "feat: agenda con recordatorios"
git push                         # subo (ya no hace falta -u origin main)
```

Y para traer cambios que estén en GitHub (otro equipo, edición web, etc.):

```bash
git pull
```

---

## Camino B — Solo interfaz web (sin terminal)

Útil si no quieres usar la consola, aunque para un proyecto grande es más
tedioso (no puedes arrastrar `node_modules`, ni deberías).

### Paso B1 · Crear el repositorio

1. https://github.com/new
2. Nombre `dashboard-personal`, elige Public/Private.
3. Aquí **sí** puedes marcar **"Add a README file"** (así el repo no queda
   vacío y puedes subir archivos por web).
4. **Create repository**.

### Paso B2 · Preparar los archivos en tu PC

GitHub web **no sube carpetas ignorables automáticamente**, así que:

1. Haz una **copia** de la carpeta del proyecto.
2. En la copia, **borra** `node_modules/` (de la raíz y de `apps/*`), cualquier
   `.next/`, `dist/`, `out/`, y **el archivo `.env`** (deja `.env.example`).
3. Comprueba que quede el `.gitignore`.

### Paso B3 · Subir por arrastrar y soltar

1. En tu repo → pestaña **"Code"** → botón **"Add file" → "Upload files"**.
2. **Arrastra** los archivos y carpetas del proyecto a la zona indicada.
   - Puedes soltar carpetas enteras (`apps`, `arquitectura`, `logs`, etc.).
   - GitHub tiene un límite de **100 archivos por subida** y **25 MB por
     archivo** vía web; si son muchos, sube por tandas.
3. Abajo, en **"Commit changes"**, escribe un mensaje
   (p. ej. `chore: subida inicial del proyecto`).
4. Deja seleccionado **"Commit directly to the main branch"**.
5. Botón **"Commit changes"**.

### Paso B4 · Editar archivos luego (web)

En cualquier archivo → icono del **lápiz** (✏️) → editas → abajo
**"Commit changes"**. Para archivos nuevos: **"Add file" → "Create new file"**.

### Paso B5 · Traer esos cambios a tu PC (cuando quieras volver a terminal)

```bash
git clone https://github.com/TU_USUARIO/dashboard-personal.git
```

---

## Errores frecuentes y solución

| Mensaje / síntoma | Causa | Solución |
|---|---|---|
| `fatal: not a git repository` | No ejecutaste `git init` o no estás en la carpeta correcta | `cd` a la raíz del proyecto y `git init` |
| `error: remote origin already exists` | Ya habías añadido un remoto | `git remote set-url origin <URL>` (en vez de `add`) |
| `Updates were rejected because the remote contains work...` | El repo de GitHub tenía README/.gitignore y tu local no | `git pull origin main --allow-unrelated-histories`, resuelve conflictos, `git push` |
| Te pide usuario/contraseña una y otra vez | Falta credential helper o el PAT caducó | Configura `credential.helper` o regenera el token (Paso A7) |
| `Support for password authentication was removed` | Metiste tu contraseña en vez del token | Usa un **PAT** o SSH (Paso A7) |
| Subiste `.env` sin querer | El `.gitignore` no estaba al hacer `git add` | Ver **"Si subiste un secreto"** abajo |
| `src refspec main does not match any` | Hiciste `push` sin ningún commit | `git add . && git commit -m "..."` y reintenta |
| Archivos enormes / `node_modules` en el commit | `git add .` antes de tener `.gitignore` | `git rm -r --cached node_modules` y vuelve a commitear |

### Si subiste un secreto (`.env`, un token, una contraseña)

1. **Considera ese secreto comprometido**: cámbialo/rótalo ya
   (nuevas claves JWT, nueva contraseña de BD…).
2. Quítalo del repo:
   ```bash
   git rm --cached .env
   echo ".env" >> .gitignore
   git commit -m "chore: dejar de rastrear .env"
   git push
   ```
3. Ojo: seguirá visible en el **historial**. Para borrarlo del historial por
   completo usa `git filter-repo` o el *BFG Repo-Cleaner* (avanzado), o si el
   repo es nuevo y sin colaboradores, lo más simple es **borrar el repo en
   GitHub y volver a subirlo limpio**.

---

## Checklist antes de tu primer `push`

- [ ] `git --version` funciona.
- [ ] `git config --global user.email` es el de tu cuenta GitHub.
- [ ] Estás en la raíz (`pnpm-workspace.yaml` visible).
- [ ] Existe `.gitignore` en la raíz.
- [ ] `git status` **no** muestra `.env` ni `node_modules/`.
- [ ] El repositorio en GitHub se creó **vacío** (Camino A).
- [ ] Tienes lista tu autenticación (GitHub CLI, PAT o SSH).

---

# 📚 Teoría y fundamentos

Para entender *por qué* haces cada paso.

## 1. Control de versiones y Git

Un **sistema de control de versiones (VCS)** guarda la historia de tu proyecto:
quién cambió qué, cuándo y por qué, y te deja volver atrás.

**Git** es un VCS **distribuido**: cada copia del repositorio (tu PC, GitHub,
la de un compañero) contiene **todo el historial**, no solo la última versión.
Ventajas: trabajas sin conexión, no dependes de un servidor central para tener
el historial, y hacer ramas/experimentos es barato.

## 2. Git ≠ GitHub

| | Qué es | Dónde vive |
|---|---|---|
| **Git** | El programa/herramienta de control de versiones | En tu computador |
| **GitHub** | Un servicio en la nube que **aloja** repositorios Git y añade cosas encima (issues, pull requests, Actions, permisos) | En internet |

Alternativas a GitHub: GitLab, Bitbucket, Gitea, Codeberg. Todas hablan Git.

## 3. Las tres zonas de Git

```
   Working Directory        Staging Area (Index)        Repository (.git)
  (tus archivos reales)  →   (lo que irá al commit)  →  (historial permanente)
        git add ─────────────────►      git commit ──────────────►
```

- **Working directory:** la carpeta con tus archivos tal cual los editas.
- **Staging area / índice:** una "sala de espera". Con `git add` eliges
  *exactamente* qué cambios entran en el próximo commit (puedes subir unos
  archivos y dejar otros para después).
- **Repositorio (`.git/`):** la base de datos con todos los commits.

## 4. El commit

Un **commit** es una **instantánea inmutable** del proyecto en un momento dado,
con:

- un identificador único (*hash* SHA, p. ej. `a1b2c3d…`),
- autor, fecha y **mensaje**,
- un puntero a su commit **padre** (así se forma la cadena histórica).

Buenas prácticas:

- Commits **pequeños y con sentido único** ("añade validación al login"), no
  "cambios varios".
- Mensajes en **imperativo** y descriptivos. Convención *Conventional Commits*:
  `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `test:`.

## 5. Ramas (branches)

Una **rama** es un puntero móvil a un commit. `main` es la rama principal.
Crear una rama (`git switch -c mi-feature`) te deja trabajar aislado sin tocar
`main`; luego se **fusiona** (`merge`) o se integra vía **Pull Request** en
GitHub. Como Git es distribuido y las ramas son solo punteros, crearlas y
borrarlas es instantáneo.

> En esta guía subimos directo a `main` porque es un proyecto personal. En
> equipo, lo normal es: rama → PR → revisión → merge.

## 6. Repositorio remoto y `origin`

Un **remoto** es otra copia del repositorio, normalmente en un servidor.
`git remote add origin <URL>` registra esa copia con el apodo **`origin`**
(es solo un nombre por convención; podrías llamarlo distinto).

- `git push` = "envía mis commits locales al remoto".
- `git pull` = `git fetch` (descarga commits nuevos) + `git merge` (los integra).
- `git clone` = crea una copia local completa de un remoto.

`git push -u origin main` añade el `-u` (*upstream*) para **vincular** tu `main`
local con `origin/main`; después basta `git push` / `git pull` a secas.

## 7. `.gitignore`

Archivo de texto con **patrones de rutas que Git debe ignorar**. Sirve para no
versionar:

- **Dependencias** (`node_modules/`): se reinstalan con `pnpm install`; pesan
  cientos de MB y cambian por plataforma.
- **Artefactos de build** (`dist/`, `.next/`, `out/`): se regeneran.
- **Secretos y config local** (`.env`): credenciales que **no deben salir de tu
  máquina**.
- **Basura del sistema/editor** (`.DS_Store`, `.idea/`).

Regla de oro: **el repo debe contener solo lo necesario para reconstruir el
proyecto**, más el código y la documentación. Todo lo derivado o secreto, fuera.

> `.gitignore` solo afecta a archivos **aún no rastreados**. Si ya commiteaste
> algo, hay que quitarlo con `git rm --cached <archivo>`.

## 8. Autenticación: HTTPS + PAT vs SSH

Para escribir en un repo remoto debes **demostrar quién eres**.

- **HTTPS + Token (PAT):** te conectas por `https://…` y te identificas con un
  **token** (cadena secreta con permisos y caducidad) en lugar de contraseña.
  Fácil de empezar; el token se guarda en un *credential helper* del sistema.
- **SSH:** usas un par de llaves **criptográficas** (pública + privada). Subes
  la **pública** a GitHub; la **privada** nunca sale de tu equipo. Al conectar,
  tu máquina firma un reto y GitHub lo verifica. Más cómodo a largo plazo, sin
  tokens que caducan.
- **GitHub CLI (`gh`)** hace el flujo OAuth por navegador y configura el
  *credential helper* por ti: es la vía más simple.

**Nunca** publiques un token o una llave privada. Trátalos como contraseñas.

## 9. Por qué el repo remoto debe crearse vacío (Camino A)

Si en GitHub marcas "Add README/.gitignore/license", el repo remoto ya tiene
**1 commit** que tu repo local no conoce. Al hacer `git push`, Git ve dos
historias sin ancestro común y **rechaza** la subida para no perder datos. Por
eso: repo remoto **vacío**, y tu primer commit es el local. (Si ya pasó, se
arregla con `git pull --allow-unrelated-histories`.)

## 10. Flujo mental resumido

```
editar archivos
   │  git add        (elijo qué va)
   ▼
staging
   │  git commit -m  (fotografío el proyecto, con mensaje)
   ▼
historial local (.git)
   │  git push       (envío a GitHub)
   ▼
GitHub (origin/main)
   ▲
   │  git pull        (traigo lo que otros/yo subí desde otro lado)
```

---

## Referencias oficiales

- Documentación de Git: https://git-scm.com/doc
- Guía de inicio de GitHub: https://docs.github.com/es/get-started
- Sobre tokens (PAT): https://docs.github.com/es/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- Conectar con SSH: https://docs.github.com/es/authentication/connecting-to-github-with-ssh
- GitHub CLI: https://cli.github.com/manual/
- Libro *Pro Git* (gratis, español): https://git-scm.com/book/es/v2
