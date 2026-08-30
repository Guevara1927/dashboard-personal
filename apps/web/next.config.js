// Carga el .env de la raíz del monorepo (Node 22: process.loadEnvFile).
const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
for (const p of [resolve(__dirname, '../../.env'), resolve(__dirname, '.env')]) {
  if (existsSync(p)) {
    try {
      process.loadEnvFile(p);
    } catch {
      /* Node sin loadEnvFile: exportar las variables manualmente */
    }
    break;
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Export estático: no hay servidor Next.js en runtime (ver stack/stack.md §2).
  output: 'export',
  reactStrictMode: true,
  images: { unoptimized: true },
  // El lint se ejecuta aparte con `pnpm lint`; no bloquea el build.
  eslint: { ignoreDuringBuilds: true },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
    NEXT_PUBLIC_APP_TIMEZONE: process.env.NEXT_PUBLIC_APP_TIMEZONE ?? 'America/Bogota',
  },
};

module.exports = nextConfig;
