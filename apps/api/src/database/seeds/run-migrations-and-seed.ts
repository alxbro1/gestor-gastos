import { AppDataSource } from '../data-source';
import { runInitialSeed } from './initial.seed';

async function bootstrap(): Promise<void> {
  await AppDataSource.initialize();
  await AppDataSource.runMigrations();
  await runInitialSeed(AppDataSource);
  await AppDataSource.destroy();
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
