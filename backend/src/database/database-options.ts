import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { DataSourceOptions } from 'typeorm';
import { Env } from '../config/env.schema';
import { entities } from './entities';
import { migrations } from './migrations';
import { SnakeNamingStrategy } from './naming.strategy';

type DatabaseEnv = Pick<Env, 'DATABASE_PATH' | 'DATABASE_MIGRATIONS_RUN' | 'DATABASE_LOGGING'>;

export function resolveDatabasePath(databasePath: string): string {
  if (databasePath === ':memory:') return databasePath;
  const absolute = isAbsolute(databasePath) ? databasePath : resolve(process.cwd(), databasePath);
  mkdirSync(dirname(absolute), { recursive: true });
  return absolute;
}

export function buildDataSourceOptions(env: DatabaseEnv): DataSourceOptions {
  const database = resolveDatabasePath(env.DATABASE_PATH);
  const inMemory = database === ':memory:';
  return {
    type: 'better-sqlite3',
    database,
    entities,
    migrations,
    migrationsRun: env.DATABASE_MIGRATIONS_RUN,
    migrationsTableName: 'migration_history',
    synchronize: false,
    logging: env.DATABASE_LOGGING ? ['query', 'error'] : ['error'],
    namingStrategy: new SnakeNamingStrategy(),
    enableWAL: !inMemory,
    timeout: 5000,
    prepareDatabase: (db: { pragma: (sql: string) => unknown }) => {
      db.pragma('busy_timeout = 5000');
      db.pragma('foreign_keys = ON');
    },
  };
}
