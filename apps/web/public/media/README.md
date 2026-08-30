# Media del login

Coloca aquí el **video de fondo** de la pantalla de inicio de sesión.

| Archivo | Obligatorio | Notas |
|---|---|---|
| `login-bg.mp4` | Recomendado | Formato universal. |
| `login-bg.webm` | Opcional | Más liviano; el navegador lo prefiere si existe. |
| `login-poster.jpg` | Opcional | Imagen mostrada mientras carga el video. |

**Recomendaciones:** 1920×1080, sin audio, 10–20 s en bucle, ≤ 6 MB.

Si no colocas ningún archivo, el login muestra automáticamente un degradado
animado de reserva (la pantalla no se rompe).

La ruta pública final será `/(media)/login-bg.mp4` — es decir, referenciada
como `/media/login-bg.mp4` desde el código (ya configurado en
`src/app/login/page.tsx`).
