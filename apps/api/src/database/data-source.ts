import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { resolve } from 'path';
import { User } from '../modules/users/entities/user.entity';
import { Account } from '../modules/accounts/entities/account.entity';
import { AccountMember } from '../modules/accounts/entities/account-member.entity';
import { Invitation } from '../modules/invitations/entities/invitation.entity';
import { Category } from '../modules/categories/entities/category.entity';
import { Transaction } from '../modules/transactions/entities/transaction.entity';
import { TransactionSplit } from '../modules/transactions/entities/transaction-split.entity';
import { Settlement } from '../modules/balances/entities/settlement.entity';

dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });

const baseDir = __dirname;

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3307,
  username: process.env.DB_USER || 'gastos',
  password: process.env.DB_PASSWORD || 'gastos',
  database: process.env.DB_NAME || 'gastos',
  entities: [
    User,
    Account,
    AccountMember,
    Invitation,
    Category,
    Transaction,
    TransactionSplit,
    Settlement,
  ],
  migrations: [resolve(baseDir, 'migrations/*.{ts,js}')],
  synchronize: false,
  logging: false,
});
