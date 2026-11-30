import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });

const rootDir = process.cwd();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3307,
  username: process.env.DB_USER || 'gastos',
  password: process.env.DB_PASSWORD || 'gastos',
  database: process.env.DB_NAME || 'gastos',
  entities: [
    resolve(rootDir, 'src/modules/users/entities/user.entity.ts'),
    resolve(rootDir, 'src/modules/accounts/entities/account.entity.ts'),
    resolve(rootDir, 'src/modules/accounts/entities/account-member.entity.ts'),
    resolve(rootDir, 'src/modules/invitations/entities/invitation.entity.ts'),
    resolve(rootDir, 'src/modules/categories/entities/category.entity.ts'),
    resolve(rootDir, 'src/modules/transactions/entities/transaction.entity.ts'),
    resolve(rootDir, 'src/modules/transactions/entities/transaction-split.entity.ts'),
    resolve(rootDir, 'src/modules/balances/entities/settlement.entity.ts'),
  ],
  migrations: [resolve(rootDir, 'src/database/migrations/*.ts')],
  synchronize: false,
  logging: false,
});
