import {
  AccountKind,
  Currency,
  RateSource,
  SplitMode,
  TransactionType,
} from '@gastos/shared';
import { TransactionsService } from './transactions.service';
import type { Account } from '../accounts/entities/account.entity';
import type { User } from '../users/entities/user.entity';

describe('TransactionsService.createBulk', () => {
  const user: User = {
    id: 'user-1',
    name: 'Alex',
    email: 'alex@test.com',
    preferredRateSource: RateSource.BLUE,
  } as User;

  const account: Account = {
    id: 'acc-1',
    name: 'Hogar',
    kind: AccountKind.SHARED,
    splitMode: SplitMode.EQUAL,
    ownerId: 'user-1',
    members: [
      { userId: 'user-1', sharePercent: null },
      { userId: 'user-2', sharePercent: null },
    ],
  } as unknown as Account;

  function buildService() {
    const savedTransactions: unknown[] = [];
    const savedSplits: unknown[] = [];

    const txManagerRepo = {
      create: jest.fn((data) => ({ id: `tx-${savedTransactions.length + 1}`, ...data })),
      save: jest.fn(async (entity) => {
        savedTransactions.push(entity);
        return entity;
      }),
    };

    const splitManagerRepo = {
      create: jest.fn((data) => data),
      save: jest.fn(async (entities) => {
        savedSplits.push(...entities);
        return entities;
      }),
    };

    const manager = {
      getRepository: jest.fn((entityClass: { name: string }) =>
        entityClass.name === 'Transaction' ? txManagerRepo : splitManagerRepo,
      ),
    };

    const txRepo = {
      manager: {
        transaction: jest.fn(async (cb: (m: typeof manager) => Promise<void>) => cb(manager)),
      },
    };

    const accountRepo = {
      findOne: jest.fn(async () => account),
    };

    const ratesService = {
      getRate: jest.fn(async () => ({ sell: 1200 })),
    };

    const service = new TransactionsService(
      txRepo as never,
      {} as never,
      accountRepo as never,
      {} as never,
      ratesService as never,
    );

    return { service, txRepo, ratesService, savedTransactions, savedSplits };
  }

  it('persists bulk items atomically and resolves USD rate once', async () => {
    const { service, txRepo, ratesService, savedTransactions, savedSplits } =
      buildService();

    const result = await service.createBulk('acc-1', user, {
      items: [
        {
          type: TransactionType.EXPENSE,
          description: 'Supermercado',
          amount: 100,
          currency: Currency.ARS,
          occurredAt: '2026-11-28',
        },
        {
          type: TransactionType.EXPENSE,
          description: 'Cloud',
          amount: 10,
          currency: Currency.USD,
          occurredAt: '2026-11-29',
        },
        {
          type: TransactionType.INCOME,
          description: 'Reintegro',
          amount: 5,
          currency: Currency.USD,
          occurredAt: '2026-11-30',
        },
      ],
    });

    expect(result).toEqual({ count: 3 });
    expect(txRepo.manager.transaction).toHaveBeenCalledTimes(1);
    expect(ratesService.getRate).toHaveBeenCalledTimes(1);
    expect(savedTransactions).toHaveLength(3);
    expect(savedSplits).toHaveLength(4);
  });

  it('rejects before opening a DB transaction when a payer is not a member', async () => {
    const { service, txRepo } = buildService();

    await expect(
      service.createBulk('acc-1', user, {
        items: [
          {
            type: TransactionType.EXPENSE,
            description: 'Cena',
            amount: 500,
            currency: Currency.ARS,
            paidById: 'non-member',
            occurredAt: '2026-11-28',
          },
        ],
      }),
    ).rejects.toThrow('Payer is not a member of the account');

    expect(txRepo.manager.transaction).not.toHaveBeenCalled();
  });
});

describe('TransactionsService.update', () => {
  const user: User = {
    id: 'user-1',
    name: 'Alex',
    email: 'alex@test.com',
    preferredRateSource: RateSource.BLUE,
  } as User;

  const account: Account = {
    id: 'acc-1',
    name: 'Hogar',
    kind: AccountKind.SHARED,
    splitMode: SplitMode.EQUAL,
    ownerId: 'user-1',
    members: [
      { userId: 'user-1', sharePercent: null },
      { userId: 'user-2', sharePercent: null },
    ],
  } as unknown as Account;

  it('updates fields, recalculates splits, and converts USD to ARS', async () => {
    const existingTx = {
      id: 'tx-1',
      accountId: 'acc-1',
      createdById: 'user-1',
      paidById: 'user-1',
      categoryId: null,
      type: TransactionType.EXPENSE,
      description: 'Original',
      amountMinor: 10000,
      currency: Currency.ARS,
      exchangeRate: 1,
      rateSource: null,
      amountArsMinor: 10000,
      occurredAt: '2026-11-30',
      receiptKey: null,
    };

    const deletedSplits: unknown[] = [];
    const savedSplits: unknown[] = [];

    const txManagerRepo = {
      save: jest.fn(async (entity) => entity),
    };
    const splitManagerRepo = {
      delete: jest.fn(async (criteria) => {
        deletedSplits.push(criteria);
      }),
      create: jest.fn((data) => data),
      save: jest.fn(async (entities) => {
        savedSplits.push(...entities);
        return entities;
      }),
    };
    const manager = {
      getRepository: jest.fn((entityClass: { name: string }) =>
        entityClass.name === 'Transaction' ? txManagerRepo : splitManagerRepo,
      ),
    };

    const txRepo = {
      findOne: jest.fn(async () => existingTx),
      manager: {
        transaction: jest.fn(async (cb: (m: typeof manager) => Promise<void>) => cb(manager)),
      },
    };

    const accountRepo = {
      findOne: jest.fn(async () => account),
    };

    const ratesService = {
      getRate: jest.fn(async () => ({ sell: 1200 })),
    };

    const service = new TransactionsService(
      txRepo as never,
      {} as never,
      accountRepo as never,
      {} as never,
      ratesService as never,
    );

    const updated = await service.update('acc-1', 'tx-1', user, {
      description: 'Editado',
      amount: 10,
      currency: Currency.USD,
      exchangeRate: 1300,
    });

    expect(updated.description).toBe('Editado');
    expect(updated.amountMinor).toBe(1000);
    expect(updated.amountArsMinor).toBe(1300000);
    expect(deletedSplits).toEqual([{ transactionId: 'tx-1' }]);
    expect(savedSplits).toHaveLength(2);
  });
});

describe('TransactionsService.list ordering', () => {
  it('orders by occurredAt DESC, createdAt DESC, id DESC', async () => {
    const qb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => []),
    };

    const txRepo = {
      createQueryBuilder: jest.fn(() => qb),
    };

    const service = new TransactionsService(
      txRepo as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await service.list('acc-1', { limit: 20 });

    expect(qb.orderBy).toHaveBeenCalledWith('t.occurredAt', 'DESC');
    expect(qb.addOrderBy).toHaveBeenNthCalledWith(1, 't.createdAt', 'DESC');
    expect(qb.addOrderBy).toHaveBeenNthCalledWith(2, 't.id', 'DESC');
  });
});
