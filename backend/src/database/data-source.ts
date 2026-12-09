import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { loadEnv } from '../config/env.schema';
import { buildDataSourceOptions } from './database-options';

const envFile = resolve(process.cwd(), '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const appDataSource = new DataSource(buildDataSourceOptions(loadEnv()));

export default appDataSource;
