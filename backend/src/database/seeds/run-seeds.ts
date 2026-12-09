import 'reflect-metadata';
import dataSource from '../data-source';
import { loadEnv } from '../../config/env.schema';
import { entities } from '../entities';
import { seedAccessControl } from './access.seed';
import { seedEngagement } from './engagement.seed';
import { seedGeo } from './geo.seed';
import { refreshListingAggregates, seedHistory } from './history.seed';
import { seedListings } from './listings.seed';
import { seedUsers } from './users.seed';

async function run(): Promise<void> {
  const env = loadEnv();
  const startedAt = Date.now();
  await dataSource.initialize();
  try {
    const pending = await dataSource.showMigrations();
    if (pending) {
      throw new Error('There are pending migrations. Run "npm run migration:run -w backend" first.');
    }
    await dataSource.transaction(async (manager) => {
      await seedAccessControl(manager);
      const geo = await seedGeo(manager);
      const users = await seedUsers(manager, env.BCRYPT_ROUNDS);
      const listings = await seedListings(manager, geo, users);
      await seedHistory(manager, users, listings);
      await refreshListingAggregates(manager);
      await seedEngagement(manager, users, geo, listings);
    });
    const tables = entities.map((entity) => dataSource.getMetadata(entity).tableName);
    const joinTables = ['user_role', 'role_permission', 'accommodation_amenity'];
    const counts: Record<string, number> = {};
    for (const table of [...tables, ...joinTables]) {
      const [row] = await dataSource.query(`SELECT COUNT(*) AS total FROM "${table}"`);
      counts[table] = Number(row.total);
    }
    process.stdout.write(`Seed finished in ${Date.now() - startedAt} ms\n`);
    process.stdout.write(`${JSON.stringify(counts, null, 2)}\n`);
  } finally {
    await dataSource.destroy();
  }
}

run().catch((error: unknown) => {
  process.stderr.write(`Seed failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
  process.exit(1);
});
