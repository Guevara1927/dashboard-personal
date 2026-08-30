/**
 * Carga el archivo .env ANTES de que arranque Nest.
 * Se busca primero en la raíz del monorepo y luego en la carpeta de la app.
 * Usa la API nativa de Node 22 (`process.loadEnvFile`), sin dependencias.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const candidates = [
  resolve(process.cwd(), '../../.env'), // raíz del monorepo (ejecución vía pnpm --filter)
  resolve(process.cwd(), '.env'), // carpeta de la app
];

for (const path of candidates) {
  if (existsSync(path)) {
    try {
      (process as unknown as { loadEnvFile: (p: string) => void }).loadEnvFile(path);
    } catch {
      // Node < 20.12 no tiene loadEnvFile; el usuario debe exportar las vars.
    }
    break;
  }
}
