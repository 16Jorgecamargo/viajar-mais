import { z } from 'zod';

const booleanFromString = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((value) => value === true || value === 'true' || value === '1');

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_PATH: z.string().min(1).default('data/viajar.sqlite'),
  DATABASE_MIGRATIONS_RUN: booleanFromString.default(false),
  DATABASE_LOGGING: booleanFromString.default(false),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET precisa de pelo menos 32 caracteres'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).default(900),
  REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(5),
  COOKIE_SECURE: booleanFromString.default(false),
  APP_URL: z.url().default('http://localhost:3000'),
  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_SECURE: booleanFromString.default(false),
  SMTP_REQUIRE_TLS: booleanFromString.default(false),
  MAIL_ENABLED: booleanFromString.default(true),
  EMAIL_VERIFICATION_REQUIRED: booleanFromString.default(true),
  MAIL_FROM: z.string().min(3).default('Viajar+ <nao-responda@viajar.local>'),
  NTFY_URL: z.url().default('http://localhost:8080'),
  UPLOADS_DIR: z.string().min(1).default('uploads'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  return result.data;
}

let cachedEnv: Env | undefined;

export function loadEnv(): Env {
  cachedEnv ??= validateEnv(process.env);
  return cachedEnv;
}
