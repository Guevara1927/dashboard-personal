import { z } from 'zod';

/**
 * Validación estricta de variables de entorno (stack.md §3 — "uso estricto de Zod").
 * Si algo falta o es inválido, la API no arranca.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  DATABASE_URL: z.string().url(),

  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().positive().default(3001),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),

  JWT_ACCESS_SECRET: z.string().min(24, 'JWT_ACCESS_SECRET demasiado corto'),
  JWT_REFRESH_SECRET: z.string().min(24, 'JWT_REFRESH_SECRET demasiado corto'),
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL: z.coerce.number().int().positive().default(1_209_600),

  STORAGE_DIR: z.string().default('storage/uploads'),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().default(25),

  APP_TIMEZONE: z.string().default('America/Bogota'),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function loadEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => ` - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Variables de entorno inválidas:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}
