# Stack Tecnológico Seguro 2026 (Revisado) — Guía para el Agente de Desarrollo

> **Estado:** Revisión de seguridad al 01/06/2026. Corrige versiones desactualizadas y replantea recomendaciones cuya justificación era imprecisa.
> **Principio rector:** la mayoría de los incidentes de 2026 (Axios, Trivy, Shai-Hulud, Vercel) son ataques de **cadena de suministro a nivel de registro/OAuth**, no fallos del gestor de paquetes. Defenderse exige *pinning verificable*, *cooldown de dependencias* y *mínimos privilegios en CI*, no solo cambiar de herramienta.

---

## 0. Resumen de correcciones aplicadas

| Ítem | Antes | Ahora | Motivo |
|---|---|---|---|
| Next.js | 15.2.4 | **15.5.18** (o 16.2.6) | 15.2.4 arrastra RCE de RSC (CVE-2025-55182, CVSS 10), DoS y SSRF; los minors viejos no se parchean. |
| Node.js | 22.14.0 | **22.22.3** | Releases de seguridad de dic-25, ene, mar y may de 2026 (CVE-2025-55131 y otros). |
| Axios (blacklist) | "troyano en versiones recientes" | "versiones maliciosas puntuales 1.14.1 / 0.30.4" | Solo 2 versiones, activas ~3 h el 31/03/2026. La librería no está infectada de forma permanente. |
| Trivy | obligatorio, sin pinning | versión limpia + Actions por **SHA** | El propio Trivy fue comprometido en mar-2026 (binarios 0.69.4–0.69.6, tags de la Action). |
| pnpm | "sustituye a npm por seguridad" | pnpm + **cooldown (`minimumReleaseAge`)** | pnpm usa el mismo registro npm; el cambio de CLI no protege del registro. |

---

## 1. Componentes del Stack

El agente debe ceñirse a estas versiones (o superiores dentro del mismo minor parcheado):

- **Frontend:** Next.js **15.5.18** (App Router) o 16.2.6; React **19.2.x** (paquetes `react-server-dom-*` en 19.2.6+); Tailwind CSS 4.0; Zustand 5.0.3.
- **Cliente HTTP:** `ky` (verificar última estable con `pnpm audit`). *Axios queda en blacklist por política — ver §4.*
- **Backend:** NestJS 11 con Fastify 5.x.
- **Base de Datos:** PostgreSQL 17.x con Prisma 6.x como ORM.
- **Gestor de Paquetes:** pnpm 10.x (última estable). Obligatorio.
- **Runtime:** Node.js **22.22.3** (LTS).

> ⚠️ **Verificar antes de fijar:** las versiones de Prisma, NestJS, Fastify, PostgreSQL, Zod, Helmet, `ky`, Zustand y Tailwind no fueron auditadas CVE por CVE en esta revisión. Ejecutar `pnpm audit --audit-level=high` y revisar el advisory de cada proyecto antes de congelar el `lockfile`. Las versiones exactas envejecen rápido.

---

## 2. Infraestructura y Deploy

No se utiliza Vercel (ver §4). Alternativas aprobadas:

- **Frontend (Cloudflare Pages):** `next.config.js` con `output: 'export'` e `images.unoptimized: true`.
  - *Nota de seguridad positiva:* al ser export estático **no hay servidor Next.js en producción**, lo que neutraliza la mayoría de CVEs server-side de Next.js (RCE de RSC, SSRF de WebSocket, DoS). Aun así, el entorno de desarrollo (`next dev`) y el build sí usan la versión instalada → mantenerla parcheada.
- **Backend/DB (Railway):** despliegue con `railway up`. Incluye Postgres 17.x y Redis 8.x.
- **CI/CD:** preferencia por GitLab CI (self-hosted o cloud). Si se usa GitHub Actions:
  - permisos mínimos (`contents: read`),
  - commits firmados,
  - **todas las Actions referenciadas por SHA de commit, NO por tag** (el ataque a Trivy de mar-2026 explotó force-push de tags),
  - tokens de corta duración / OIDC, nunca tokens clásicos de larga vida en variables de entorno.

---

## 3. Instrucciones de Seguridad Críticas (Compliance)

El agente debe validar que cada cambio cumpla con:

- **Docker:** imágenes `node:22-alpine`, multi-stage, usuario no-root (`USER node`).
- **Escaneo:** ejecutar Trivy antes de cada deploy para detectar vulnerabilidades críticas/altas, **con estas salvaguardas obligatorias**:
  - usar una versión de Trivy **limpia** (evitar binarios 0.69.4–0.69.6 comprometidos),
  - si corre como GitHub Action, pinear `aquasecurity/trivy-action` / `setup-trivy` por SHA,
  - tratar el scanner como un componente de cadena de suministro más, no como una fuente de confianza ciega.
- **Seguridad API:** Helmet 8.x y `@nestjs/throttler` en el backend.
- **Validación:** uso estricto de Zod para validación de esquemas y tipos.
- **Gestión de secretos:** secretos cifrados en reposo, OAuth de terceros auditado y con scopes mínimos (lección directa del breach de Vercel), rotación automática de credenciales.

---

## 4. Prohibiciones (Blacklist 2026)

Bajo ninguna circunstancia el agente debe sugerir o instalar:

- **Vercel (hosting):** decisión de política tras el incidente de abril 2026, en el que un atacante accedió a sistemas internos vía una integración OAuth de un SaaS de IA (Context.ai) conectada a Google Workspace, con exposición de variables de entorno/credenciales de clientes. *Causa raíz: OAuth/SaaS de terceros, no la plataforma de hosting en sí.*
- **Versiones maliciosas concretas de Axios:** `axios@1.14.1` y `axios@0.30.4` (publicadas el 31/03/2026, RAT vía `plain-crypto-js@4.2.1`). Las versiones limpias (≤1.14.0 / ≤0.30.3) **no** están comprometidas. *Por política de este proyecto se prefiere `ky`; pero "Axios = troyano permanente" es incorrecto.*
- **Paquetes de la familia Shai-Hulud:** `@ctrl/tinycolor` (v4.1.1 y versiones envenenadas) y los 500+ paquetes afectados por el gusano (sep-2025 y oleadas posteriores). Revisar la lista actualizada antes de instalar.
- **Binarios/Actions comprometidos de Trivy:** ver §3.

> **npm NO está prohibido como registro.** pnpm consume el mismo registro npm; cambiar de CLI no protege de paquetes envenenados. Lo que protege es el **cooldown** de dependencias (abajo).

---

## 5. Comandos de Referencia para el Agente

```bash
# Auditoría en cada build
pnpm audit --audit-level=high

# Despliegue de backend y base de datos
railway up

# Despliegue del frontend estático en Cloudflare
npx wrangler pages deploy out
```

**Configuración de cooldown de dependencias (clave anti-supply-chain).** En `.npmrc` / config de pnpm, ignorar versiones recién publicadas para que la comunidad tenga tiempo de detectar releases comprometidos:

```ini
# .npmrc (pnpm) — espera N días antes de aceptar una versión recién publicada
minimum-release-age=4320   # minutos = 3 días (ajustar según política)
```

**Checklist rápido pre-deploy:**

1. `pnpm audit --audit-level=high` sin hallazgos críticos/altos.
2. Lockfile congelado y revisado; sin versiones publicadas en las últimas 72 h sin verificar.
3. Trivy (versión limpia) sin críticas/altas en la imagen.
4. Actions de CI pineadas por SHA; permisos mínimos.
5. Secretos cifrados en reposo y OAuth de terceros con scopes mínimos.

---

## 6. Buenas Prácticas de una Web $10K

Esta sección define los estándares de calidad que el agente debe aplicar en todo proyecto de alto valor. No son opcionales: son la diferencia entre entregar un sitio y entregar una herramienta de negocio.

### 6.1 Estrategia antes que diseño

El agente debe comenzar cualquier proyecto con una fase de *discovery* documentada antes de escribir una línea de código o definir paletas de color.

- Identificar el **objetivo de negocio principal** (conversión, captación de leads, reducción de soporte, etc.) y expresarlo como métrica medible.
- Mapear los **perfiles de usuario** (mínimo 2): quiénes son, qué saben, qué necesitan, qué los frena.
- Definir el **flujo de conversión primario**: la ruta de menor fricción desde la llegada hasta la acción deseada.
- Producir **wireframes de baja fidelidad** antes del diseño visual. El diseño aprueba la estructura, no la estética.
- Cualquier decisión de diseño sin justificación de negocio o UX debe señalarse y cuestionarse.

### 6.2 Performance como requisito, no como mejora

El agente debe tratar los Core Web Vitals como criterios de aceptación obligatorios, no como optimizaciones opcionales.

Umbrales mínimos exigidos en producción (medidos con Lighthouse en dispositivo móvil de gama media):

| Métrica | Umbral mínimo |
|---|---|
| LCP (Largest Contentful Paint) | ≤ 2.5 s |
| CLS (Cumulative Layout Shift) | ≤ 0.1 |
| INP (Interaction to Next Paint) | ≤ 200 ms |
| TTFB (Time to First Byte) | ≤ 600 ms |

Prácticas obligatorias para alcanzarlos:

- Imágenes en formato WebP/AVIF con `width` y `height` declarados para evitar CLS.
- Fuentes web con `font-display: swap` y preload del subset crítico.
- Código JavaScript dividido por ruta (`dynamic import`); sin bundles monolíticos.
- CSS crítico inlineado en `<head>`; resto diferido.
- CDN con cache-control agresivo para assets estáticos (`immutable`, 1 año).
- Lazy loading de imágenes fuera del viewport inicial.

### 6.3 Diseño orientado a conversión

El agente no diseña páginas: diseña decisiones del usuario.

- Cada página tiene **una acción principal** (CTA primario). Múltiples CTAs de igual jerarquía visual indican falta de estrategia.
- La jerarquía visual sigue el patrón F o Z según el tipo de contenido: escaneabilidad antes que exhaustividad.
- El copy de CTAs describe el resultado para el usuario ("Obtén tu diagnóstico gratis"), no la acción genérica ("Enviar", "Clic aquí").
- La **prueba social** (testimonios, logos de clientes, números clave) se sitúa en los puntos de mayor fricción del funnel, no al final de la página como decoración.
- Los formularios tienen el mínimo de campos necesarios. Cada campo extra reduce la conversión; justificar cualquier campo adicional con datos o hipótesis documentada.
- Los estados de error en formularios son específicos y orientados a la solución ("El email debe incluir @"), nunca genéricos ("Campo inválido").

### 6.4 SEO técnico integrado desde el diseño

El agente debe integrar SEO en la arquitectura, no añadirlo como capa posterior.

- **Arquitectura de información** definida antes del desarrollo: jerarquía de URLs limpia, sin parámetros innecesarios, sin contenido duplicado entre rutas.
- Cada página tiene `<title>` y `<meta description>` únicos, generados dinámicamente si el contenido es variable.
- **Schema markup** (JSON-LD) implementado para el tipo de entidad relevante: `Organization`, `Product`, `Article`, `FAQPage`, `BreadcrumbList` según corresponda.
- **Open Graph** y Twitter Card completos en todas las páginas públicas.
- Sitemap XML generado automáticamente y enlazado en `robots.txt`.
- Imágenes con atributo `alt` descriptivo y contextual, nunca vacío ni genérico ("imagen1.jpg").
- Internal linking planificado: las páginas de mayor valor reciben enlaces desde otras páginas del sitio.
- Redireccionamiento 301 documentado para cualquier URL que cambie de estructura.

### 6.5 Accesibilidad WCAG 2.1 AA

La accesibilidad no es opcional. Es un requisito legal en muchas jurisdicciones y amplía la audiencia alcanzable.

El agente debe garantizar:

- **Contraste de color:** ratio mínimo 4.5:1 para texto normal, 3:1 para texto grande (≥18pt o ≥14pt negrita). Verificar con herramienta automatizada en cada PR.
- **Navegación por teclado:** todos los elementos interactivos (botones, enlaces, formularios, modales) accesibles y con foco visible sin depender del mouse.
- **Atributos ARIA:** usados correctamente donde el HTML semántico no es suficiente. `aria-label` en iconos sin texto visible; `role` solo cuando el elemento nativo no existe.
- **HTML semántico:** `<nav>`, `<main>`, `<header>`, `<footer>`, `<article>`, `<section>` con landmarks correctos. Los `<div>` no tienen semántica.
- **Imágenes:** `alt` descriptivo en imágenes de contenido; `alt=""` en imágenes decorativas para que los lectores de pantalla las ignoren.
- **Formularios:** cada `<input>` tiene un `<label>` asociado mediante `for`/`id`. Los mensajes de error están vinculados al campo mediante `aria-describedby`.
- **Textos alternativos para media:** subtítulos en vídeos, transcripciones para audio.
- Ejecutar auditoría con **axe-core** o Lighthouse Accessibility en cada build de CI. Score mínimo aceptable: 95/100.

### 6.6 Código limpio y arquitectura escalable

Un proyecto de $10K debe poder ser mantenido y extendido por otro desarrollador sin necesidad de reescribir.

- **Componentes atómicos:** diseño basado en átomos, moléculas y organismos (Atomic Design o equivalente). Sin lógica de negocio en componentes de presentación.
- **Separación de responsabilidades:** hooks de datos separados de la UI; servicios de API separados de los componentes que los consumen.
- **Tipado estricto:** TypeScript en modo `strict`. Sin `any` sin justificación documentada en comentario. Sin `@ts-ignore` sin explicación.
- **Convenciones de naming consistentes:** archivos, variables, funciones y clases siguen una convención única documentada en el README del proyecto.
- **Sin magia:** evitar configuraciones implícitas o side-effects no declarados. Cada comportamiento no obvio debe tener un comentario de por qué, no de qué.
- **Tests:** cobertura mínima del 80% en lógica de negocio crítica (cálculos, transformaciones de datos, validaciones). Tests de integración para los flujos de conversión principales. Tests E2E para el happy path del funnel primario (Playwright recomendado).
- **Linting y formateo automatizados:** ESLint + Prettier configurados y ejecutados en pre-commit (Husky) y en CI. Sin commits que rompan el linter.

### 6.7 Analítica estratégica

GA instalado sin configurar no es analítica: es ruido. El agente debe implementar un sistema de medición que permita tomar decisiones.

- **Eventos mapeados al funnel:** cada paso del flujo de conversión tiene un evento con nombre consistente (`view_pricing`, `start_checkout`, `complete_form`). Nomenclatura definida antes del desarrollo en un documento de plan de medición.
- **Conversiones configuradas:** la acción principal del negocio (compra, lead, registro) está declarada como conversión en GA4 o la herramienta equivalente.
- **UTM estándar:** todos los enlaces de campañas externas usan parámetros UTM. Documentar la taxonomía de UTMs usada.
- **Dashboard de KPIs:** al menos un dashboard entregable al cliente que muestre las métricas clave sin requerir conocimiento técnico: visitas, tasa de conversión, fuente principal de tráfico, páginas con mayor abandono.
- **Consent mode:** si el proyecto opera en la UE o con tráfico europeo, implementar Consent Mode v2 de Google y un banner de cookies conforme a GDPR. Sin cookies de terceros antes del consentimiento.
- **Alertas de anomalías:** configurar alertas automáticas ante caídas bruscas de tráfico o conversiones (indicador de errores en producción).

### 6.8 Proceso colaborativo y entregables

El proceso es parte del producto. Un cliente que entiende lo que se está construyendo y por qué valida mejor, genera menos re-trabajo y recomienda más.

Fases obligatorias del proceso:

1. **Discovery** (antes de cualquier diseño o código): brief documentado, objetivos medibles, perfiles de usuario, mapa de contenidos, benchmark de competencia. Entregable: documento de Discovery aprobado por el cliente.
2. **Wireframes** (antes del diseño visual): estructura de cada página clave en baja fidelidad. Aprobación escrita antes de avanzar.
3. **Prototipo navegable** (antes del desarrollo): diseño en alta fidelidad con interacciones básicas (Figma o equivalente). Aprobación escrita antes de avanzar.
4. **Desarrollo en staging**: el cliente revisa en un entorno de pruebas, no en local del desarrollador.
5. **QA pre-lanzamiento**: checklist de QA ejecutado y documentado (performance, accesibilidad, links rotos, formularios, responsive en los breakpoints definidos, compatibilidad de navegadores).
6. **Lanzamiento y monitorización activa 72 h**: el equipo monitorea errores, performance y analítica durante los tres días siguientes al go-live.
7. **Informe post-lanzamiento a 30 días**: revisión de métricas reales vs objetivos del Discovery. Recomendaciones de iteración basadas en datos.

### 6.9 Responsive y compatibilidad

- El diseño se define **mobile-first**: los estilos base corresponden al viewport más pequeño, se expanden con media queries.
- Breakpoints estándar del proyecto definidos explícitamente y documentados. No se asumen breakpoints de ningún framework.
- Testing en dispositivos reales o emuladores verificados para los tamaños de pantalla que representen al menos el 80% del tráfico esperado (validar con datos de cliente o benchmark del sector).
- Compatibilidad de navegadores declarada en el README. Como mínimo: últimas 2 versiones de Chrome, Firefox, Safari y Edge. Sin soporte a IE11 salvo requerimiento explícito documentado.
- Touch targets mínimos de 44×44 px en interfaces móviles (estándar Apple HIG / WCAG 2.5.5).

### 6.10 Checklist de entrega $10K

Antes de considerar un proyecto entregado, el agente debe verificar:

- [ ] Core Web Vitals dentro de umbrales (§6.2) en producción, medidos post-deploy.
- [ ] Lighthouse Accessibility ≥ 95/100.
- [ ] Lighthouse SEO ≥ 95/100.
- [ ] Sin errores de consola en producción.
- [ ] Formularios probados extremo a extremo (envío, validación, error, confirmación).
- [ ] Analítica: eventos de conversión disparándose correctamente (verificar en DebugView de GA4 o equivalente).
- [ ] `pnpm audit --audit-level=high` sin hallazgos.
- [ ] Trivy sin críticas/altas en la imagen de producción.
- [ ] README del proyecto actualizado: setup local, variables de entorno requeridas, proceso de deploy.
- [ ] Credenciales de staging/producción rotadas post-desarrollo (ningún secreto de desarrollo activo en producción).
- [ ] Dashboard de KPIs entregado y validado con el cliente.
- [ ] Informe de QA firmado.
