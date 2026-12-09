import 'reflect-metadata';
import dataSource from './data-source';

async function run(): Promise<void> {
  await dataSource.initialize();
  try {
    const executed = await dataSource.runMigrations({ transaction: 'each' });
    process.stdout.write(
      executed.length > 0
        ? `Migrations executed: ${executed.map((migration) => migration.name).join(', ')}\n`
        : 'No pending migrations\n',
    );
  } finally {
    await dataSource.destroy();
  }
}

run()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    process.stderr.write(`Migration failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
    process.exit(1);
  });
