import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_PATH: ':memory:',
  DATABASE_MIGRATIONS_RUN: 'true',
  JWT_ACCESS_SECRET: 'e2e-secret-that-is-long-enough-for-hs256-signing',
  BCRYPT_ROUNDS: '4',
  AUTH_RATE_LIMIT: '1000',
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: '1',
  NTFY_URL: 'http://127.0.0.1:9',
  UPLOADS_DIR: mkdtempSync(join(tmpdir(), 'viajar-e2e-uploads-')),
});
