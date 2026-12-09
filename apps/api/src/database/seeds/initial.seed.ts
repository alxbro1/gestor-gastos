import * as bcrypt from 'bcryptjs';
import { DataSource, IsNull } from 'typeorm';
import {
  AccountKind,
  Currency,
  MemberRole,
  RateSource,
  SplitMode,
  TransactionType,
} from '@gastos/shared';
import { User } from '../../modules/users/entities/user.entity';
import { Account } from '../../modules/accounts/entities/account.entity';
import { AccountMember } from '../../modules/accounts/entities/account-member.entity';
import { Category } from '../../modules/categories/entities/category.entity';
import { Transaction } from '../../modules/transactions/entities/transaction.entity';

const DEFAULT_GLOBAL_CATEGORIES = [
  { name: 'Supermercado', type: TransactionType.EXPENSE, color: '#10b981' },
  { name: 'Servicios', type: TransactionType.EXPENSE, color: '#3b82f6' },
  { name: 'Alquiler', type: TransactionType.EXPENSE, color: '#8b5cf6' },
  { name: 'Transporte', type: TransactionType.EXPENSE, color: '#f59e0b' },
  { name: 'Salud', type: TransactionType.EXPENSE, color: '#ef4444' },
  { name: 'Ocio', type: TransactionType.EXPENSE, color: '#ec4899' },
  { name: 'Restaurantes', type: TransactionType.EXPENSE, color: '#f97316' },
  { name: 'Viajes', type: TransactionType.EXPENSE, color: '#06b6d4' },
  { name: 'Educación', type: TransactionType.EXPENSE, color: '#6366f1' },
  { name: 'Indumentaria', type: TransactionType.EXPENSE, color: '#d946ef' },
  { name: 'Hogar', type: TransactionType.EXPENSE, color: '#84cc16' },
  { name: 'Tecnología', type: TransactionType.EXPENSE, color: '#0ea5e9' },
  { name: 'Suscripciones', type: TransactionType.EXPENSE, color: '#a855f7' },
  { name: 'Mascotas', type: TransactionType.EXPENSE, color: '#eab308' },
  { name: 'Impuestos', type: TransactionType.EXPENSE, color: '#dc2626' },
  { name: 'Regalos', type: TransactionType.EXPENSE, color: '#f43f5e' },
  { name: 'Seguros', type: TransactionType.EXPENSE, color: '#14b8a6' },
  { name: 'Delivery', type: TransactionType.EXPENSE, color: '#fb923c' },
  { name: 'Otros', type: TransactionType.EXPENSE, color: '#6b7280' },
  { name: 'Sueldo', type: TransactionType.INCOME, color: '#10b981' },
  { name: 'Freelance', type: TransactionType.INCOME, color: '#3b82f6' },
  { name: 'Inversiones', type: TransactionType.INCOME, color: '#059669' },
  { name: 'Reembolsos', type: TransactionType.INCOME, color: '#0ea5e9' },
  { name: 'Ventas', type: TransactionType.INCOME, color: '#8b5cf6' },
  { name: 'Regalos recibidos', type: TransactionType.INCOME, color: '#ec4899' },
  { name: 'Otros ingresos', type: TransactionType.INCOME, color: '#6b7280' },
];

export async function runInitialSeed(dataSource: DataSource): Promise<void> {
  const userRepo = dataSource.getRepository(User);
  const accountRepo = dataSource.getRepository(Account);
  const memberRepo = dataSource.getRepository(AccountMember);
  const categoryRepo = dataSource.getRepository(Category);
  const transactionRepo = dataSource.getRepository(Transaction);

  for (const cat of DEFAULT_GLOBAL_CATEGORIES) {
    const existing = await categoryRepo.findOne({
      where: { name: cat.name, accountId: IsNull() },
    });
    if (!existing) {
      await categoryRepo.save(categoryRepo.create({ ...cat, accountId: null }));
    }
  }

  const rawPassword = process.env.SEED_PASSWORD || 'gastos123';
  const passwordHash = await bcrypt.hash(rawPassword, 10);

  let alex = await userRepo.findOne({ where: { email: 'alex@gastos.local' } });
  if (!alex) {
    alex = await userRepo.save(
      userRepo.create({
        email: 'alex@gastos.local',
        name: 'Alex',
        passwordHash,
        preferredRateSource: RateSource.BLUE,
      }),
    );
  }

  let pareja = await userRepo.findOne({ where: { email: 'pareja@gastos.local' } });
  if (!pareja) {
    pareja = await userRepo.save(
      userRepo.create({
        email: 'pareja@gastos.local',
        name: 'Pareja',
        passwordHash,
        preferredRateSource: RateSource.BLUE,
      }),
    );
  }

  let alexPersonal = await accountRepo.findOne({
    where: { ownerId: alex.id, kind: AccountKind.PERSONAL },
  });
  if (!alexPersonal) {
    alexPersonal = await accountRepo.save(
      accountRepo.create({
        name: 'Cuenta Personal (Alex)',
        kind: AccountKind.PERSONAL,
        splitMode: SplitMode.NONE,
        ownerId: alex.id,
      }),
    );
    await memberRepo.save(
      memberRepo.create({
        accountId: alexPersonal.id,
        userId: alex.id,
        role: MemberRole.OWNER,
      }),
    );
  }

  let parejaPersonal = await accountRepo.findOne({
    where: { ownerId: pareja.id, kind: AccountKind.PERSONAL },
  });
  if (!parejaPersonal) {
    parejaPersonal = await accountRepo.save(
      accountRepo.create({
        name: 'Cuenta Personal (Pareja)',
        kind: AccountKind.PERSONAL,
        splitMode: SplitMode.NONE,
        ownerId: pareja.id,
      }),
    );
    await memberRepo.save(
      memberRepo.create({
        accountId: parejaPersonal.id,
        userId: pareja.id,
        role: MemberRole.OWNER,
      }),
    );
  }

  let hogar = await accountRepo.findOne({
    where: { name: 'Hogar', kind: AccountKind.SHARED },
  });
  if (!hogar) {
    hogar = await accountRepo.save(
      accountRepo.create({
        name: 'Hogar',
        kind: AccountKind.SHARED,
        splitMode: SplitMode.NONE,
        ownerId: alex.id,
      }),
    );
    await memberRepo.save([
      memberRepo.create({
        accountId: hogar.id,
        userId: alex.id,
        role: MemberRole.OWNER,
      }),
      memberRepo.create({
        accountId: hogar.id,
        userId: pareja.id,
        role: MemberRole.MEMBER,
      }),
    ]);
  }

  let vacaciones = await accountRepo.findOne({
    where: { name: 'Vacaciones', kind: AccountKind.SHARED },
  });
  if (!vacaciones) {
    vacaciones = await accountRepo.save(
      accountRepo.create({
        name: 'Vacaciones',
        kind: AccountKind.SHARED,
        splitMode: SplitMode.NONE,
        ownerId: alex.id,
      }),
    );
    await memberRepo.save([
      memberRepo.create({
        accountId: vacaciones.id,
        userId: alex.id,
        role: MemberRole.OWNER,
      }),
      memberRepo.create({
        accountId: vacaciones.id,
        userId: pareja.id,
        role: MemberRole.MEMBER,
      }),
    ]);
  }

  const existingTxs = await transactionRepo.count({ where: { accountId: hogar.id } });
  if (existingTxs === 0) {
    const supermarket = await categoryRepo.findOne({ where: { name: 'Supermercado' } });
    const services = await categoryRepo.findOne({ where: { name: 'Servicios' } });
    const salary = await categoryRepo.findOne({ where: { name: 'Sueldo' } });

    await transactionRepo.save([
      transactionRepo.create({
        accountId: hogar.id,
        createdById: alex.id,
        paidById: alex.id,
        categoryId: supermarket?.id ?? null,
        type: TransactionType.EXPENSE,
        description: 'Compra mensual Carrefour',
        amountMinor: 8500000,
        currency: Currency.ARS,
        exchangeRate: 1.0,
        rateSource: null,
        amountArsMinor: 8500000,
        occurredAt: '2026-11-15',
      }),
      transactionRepo.create({
        accountId: hogar.id,
        createdById: pareja.id,
        paidById: pareja.id,
        categoryId: services?.id ?? null,
        type: TransactionType.EXPENSE,
        description: 'Internet y Luz',
        amountMinor: 4200000,
        currency: Currency.ARS,
        exchangeRate: 1.0,
        rateSource: null,
        amountArsMinor: 4200000,
        occurredAt: '2026-11-10',
      }),
      transactionRepo.create({
        accountId: hogar.id,
        createdById: alex.id,
        paidById: alex.id,
        categoryId: salary?.id ?? null,
        type: TransactionType.INCOME,
        description: 'Aporte Sueldo Alex',
        amountMinor: 50000000,
        currency: Currency.ARS,
        exchangeRate: 1.0,
        rateSource: null,
        amountArsMinor: 50000000,
        occurredAt: '2026-11-01',
      }),
      transactionRepo.create({
        accountId: vacaciones.id,
        createdById: alex.id,
        paidById: alex.id,
        categoryId: null,
        type: TransactionType.EXPENSE,
        description: 'Reserva hotel Booking',
        amountMinor: 25000,
        currency: Currency.USD,
        exchangeRate: 1250.0,
        rateSource: RateSource.BLUE,
        amountArsMinor: 31250000,
        occurredAt: '2026-11-20',
      }),
    ]);
  }
}
