import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  Currency,
  CursorPage,
  RateSource,
  TransactionDto,
  TransactionType,
} from '@gastos/shared';
import { toMinor, convertToArsMinor } from '../../common/money/money';
import { decodeCursor, encodeCursor } from '../../common/pagination/cursor';
import { Account } from '../accounts/entities/account.entity';
import { AccountMember } from '../accounts/entities/account-member.entity';
import { User } from '../users/entities/user.entity';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { Transaction } from './entities/transaction.entity';
import { TransactionSplit } from './entities/transaction-split.entity';
import { CreateBulkTransactionsDto } from './dto/create-bulk-transactions.dto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { ListTransactionsQueryDto } from './dto/list-transactions-query.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { calculateSplits } from './split-calculator';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
    @InjectRepository(TransactionSplit)
    private readonly splitRepo: Repository<TransactionSplit>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountMember)
    private readonly memberRepo: Repository<AccountMember>,
    private readonly ratesService: ExchangeRatesService,
  ) {}

  async list(
    accountId: string,
    query: ListTransactionsQueryDto,
  ): Promise<CursorPage<TransactionDto>> {
    const limit = query.limit || 20;

    const qb = this.txRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.category', 'cat')
      .leftJoinAndSelect('t.paidBy', 'pb')
      .leftJoinAndSelect('t.createdBy', 'cb')
      .where('t.accountId = :accountId', { accountId });

    if (query.type) {
      qb.andWhere('t.type = :type', { type: query.type });
    }

    if (query.categoryId) {
      qb.andWhere('t.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    if (query.from) {
      qb.andWhere('t.occurredAt >= :from', { from: query.from });
    }

    if (query.to) {
      qb.andWhere('t.occurredAt <= :to', { to: query.to });
    }

    if (query.q) {
      qb.andWhere('t.description LIKE :q', { q: `%${query.q}%` });
    }

    if (query.cursor) {
      const { occurredAt, createdAt, id } = decodeCursor(query.cursor);
      qb.andWhere(
        '(t.occurredAt < :occurredAt OR (t.occurredAt = :occurredAt AND (t.createdAt < :createdAt OR (t.createdAt = :createdAt AND t.id < :id))))',
        { occurredAt, createdAt: new Date(createdAt), id },
      );
    }

    qb.orderBy('t.occurredAt', 'DESC')
      .addOrderBy('t.createdAt', 'DESC')
      .addOrderBy('t.id', 'DESC')
      .take(limit + 1);

    const rows = await qb.getMany();
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, -1) : rows;

    const lastItem = items[items.length - 1];
    const nextCursor = hasMore && lastItem ? encodeCursor(lastItem) : null;

    return {
      items: items.map((tx) => this.toDto(tx)),
      nextCursor,
    };
  }

  async create(
    accountId: string,
    currentUser: User,
    dto: CreateTransactionDto,
  ): Promise<TransactionDto> {
    const account = await this.loadAccountWithMembers(accountId);
    const defaultUsdRate =
      dto.currency === Currency.USD && !dto.exchangeRate
        ? await this.resolveDefaultUsdRate(currentUser)
        : null;

    const savedTx = await this.persistTransaction(
      this.txRepo.manager,
      account,
      currentUser,
      dto,
      defaultUsdRate,
    );

    return this.getById(savedTx.id);
  }

  async createBulk(
    accountId: string,
    currentUser: User,
    dto: CreateBulkTransactionsDto,
  ): Promise<{ count: number }> {
    const account = await this.loadAccountWithMembers(accountId);

    for (const item of dto.items) {
      this.assertPaidByMembership(account, item.paidById || currentUser.id);
    }

    const needsDefaultUsdRate = dto.items.some(
      (item) => item.currency === Currency.USD && !item.exchangeRate,
    );
    const defaultUsdRate = needsDefaultUsdRate
      ? await this.resolveDefaultUsdRate(currentUser)
      : null;

    await this.txRepo.manager.transaction(async (manager) => {
      for (const item of dto.items) {
        await this.persistTransaction(
          manager,
          account,
          currentUser,
          item,
          defaultUsdRate,
        );
      }
    });

    return { count: dto.items.length };
  }

  private async loadAccountWithMembers(accountId: string): Promise<Account> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId },
      relations: ['members'],
    });
    if (!account) throw new NotFoundException('Account not found');
    return account;
  }

  private assertPaidByMembership(account: Account, paidById: string): void {
    const isMember = account.members.some((m) => m.userId === paidById);
    if (!isMember) {
      throw new ForbiddenException('Payer is not a member of the account');
    }
  }

  private async resolveDefaultUsdRate(
    currentUser: User,
  ): Promise<{ rate: number; source: RateSource }> {
    const source = currentUser.preferredRateSource || RateSource.BLUE;
    try {
      const rateData = await this.ratesService.getRate(source);
      return { rate: rateData.sell, source };
    } catch {
      throw new UnprocessableEntityException(
        'Unable to fetch exchange rate. Please specify an exchange rate manually.',
      );
    }
  }

  private async syncSplits(
    splitManagerRepo: Repository<TransactionSplit>,
    account: Account,
    transactionId: string,
    type: TransactionType,
    amountArsMinor: number,
  ): Promise<void> {
    const isExpenseType =
      type === TransactionType.EXPENSE ||
      type === TransactionType.RECURRING_EXPENSE;

    if (!isExpenseType) return;

    const splits = calculateSplits(account.splitMode, account.members, amountArsMinor);
    if (splits.length > 0) {
      await splitManagerRepo.save(
        splits.map((s) =>
          splitManagerRepo.create({
            transactionId,
            userId: s.userId,
            amountArsMinor: s.amountArsMinor,
          }),
        ),
      );
    }
  }

  private async persistTransaction(
    manager: EntityManager,
    account: Account,
    currentUser: User,
    dto: CreateTransactionDto,
    defaultUsdRate: { rate: number; source: RateSource } | null,
  ): Promise<Transaction> {
    const paidById = dto.paidById || currentUser.id;
    this.assertPaidByMembership(account, paidById);

    const amountMinor = toMinor(dto.amount);
    let exchangeRate = 1.0;
    let rateSource: RateSource | null = null;

    if (dto.currency === Currency.USD) {
      if (dto.exchangeRate) {
        exchangeRate = dto.exchangeRate;
        rateSource = RateSource.MANUAL;
      } else if (defaultUsdRate) {
        exchangeRate = defaultUsdRate.rate;
        rateSource = defaultUsdRate.source;
      }
    }

    const amountArsMinor =
      dto.currency === Currency.USD
        ? convertToArsMinor(amountMinor, exchangeRate)
        : amountMinor;

    const txManagerRepo = manager.getRepository(Transaction);
    const splitManagerRepo = manager.getRepository(TransactionSplit);

    const tx = txManagerRepo.create({
      accountId: account.id,
      createdById: currentUser.id,
      paidById,
      categoryId: dto.categoryId || null,
      type: dto.type,
      description: dto.description,
      amountMinor,
      currency: dto.currency,
      exchangeRate,
      rateSource,
      amountArsMinor,
      occurredAt: dto.occurredAt,
      receiptKey: dto.receiptKey || null,
    });

    const savedTx = await txManagerRepo.save(tx);

    await this.syncSplits(
      splitManagerRepo,
      account,
      savedTx.id,
      savedTx.type,
      amountArsMinor,
    );

    return savedTx;
  }

  async update(
    accountId: string,
    txId: string,
    currentUser: User,
    dto: UpdateTransactionDto,
  ): Promise<TransactionDto> {
    const existing = await this.txRepo.findOne({
      where: { id: txId, accountId },
    });
    if (!existing) throw new NotFoundException('Transaction not found');

    const account = await this.loadAccountWithMembers(accountId);
    const nextPaidById = dto.paidById ?? existing.paidById;
    this.assertPaidByMembership(account, nextPaidById);

    const nextType = dto.type ?? existing.type;
    const nextCurrency = dto.currency ?? existing.currency;
    const nextAmountMinor =
      dto.amount !== undefined ? toMinor(dto.amount) : existing.amountMinor;

    let exchangeRate = 1.0;
    let rateSource: RateSource | null = null;

    if (nextCurrency === Currency.USD) {
      if (dto.exchangeRate !== undefined) {
        exchangeRate = dto.exchangeRate;
        rateSource = RateSource.MANUAL;
      } else if (existing.currency === Currency.USD) {
        exchangeRate = existing.exchangeRate;
        rateSource = existing.rateSource;
      } else {
        const defaultRate = await this.resolveDefaultUsdRate(currentUser);
        exchangeRate = defaultRate.rate;
        rateSource = defaultRate.source;
      }
    }

    const amountArsMinor =
      nextCurrency === Currency.USD
        ? convertToArsMinor(nextAmountMinor, exchangeRate)
        : nextAmountMinor;

    await this.txRepo.manager.transaction(async (manager) => {
      const txManagerRepo = manager.getRepository(Transaction);
      const splitManagerRepo = manager.getRepository(TransactionSplit);

      existing.type = nextType;
      existing.description = dto.description ?? existing.description;
      existing.amountMinor = nextAmountMinor;
      existing.currency = nextCurrency;
      existing.exchangeRate = exchangeRate;
      existing.rateSource = rateSource;
      existing.amountArsMinor = amountArsMinor;
      existing.paidById = nextPaidById;
      existing.categoryId =
        dto.categoryId !== undefined ? dto.categoryId : existing.categoryId;
      existing.occurredAt = dto.occurredAt ?? existing.occurredAt;
      existing.receiptKey =
        dto.receiptKey !== undefined ? dto.receiptKey : existing.receiptKey;

      await txManagerRepo.save(existing);
      await splitManagerRepo.delete({ transactionId: existing.id });
      await this.syncSplits(
        splitManagerRepo,
        account,
        existing.id,
        nextType,
        amountArsMinor,
      );
    });

    return this.getById(existing.id);
  }

  async getById(id: string): Promise<TransactionDto> {
    const tx = await this.txRepo.findOne({
      where: { id },
      relations: ['category', 'paidBy', 'createdBy'],
    });
    if (!tx) throw new NotFoundException('Transaction not found');
    return this.toDto(tx);
  }

  async delete(accountId: string, txId: string): Promise<void> {
    const tx = await this.txRepo.findOne({ where: { id: txId, accountId } });
    if (!tx) throw new NotFoundException('Transaction not found');
    await this.txRepo.softDelete(txId);
  }

  toDto(tx: Transaction): TransactionDto {
    return {
      id: tx.id,
      accountId: tx.accountId,
      type: tx.type,
      description: tx.description,
      amountMinor: tx.amountMinor,
      currency: tx.currency,
      exchangeRate: tx.exchangeRate,
      rateSource: tx.rateSource,
      amountArsMinor: tx.amountArsMinor,
      occurredAt:
        typeof tx.occurredAt === 'string'
          ? tx.occurredAt
          : (tx.occurredAt as Date).toISOString().slice(0, 10),
      category: tx.category
        ? {
            id: tx.category.id,
            name: tx.category.name,
            color: tx.category.color,
          }
        : null,
      paidBy: {
        id: tx.paidBy ? tx.paidBy.id : tx.paidById,
        name: tx.paidBy ? tx.paidBy.name : '',
      },
      createdBy: {
        id: tx.createdBy ? tx.createdBy.id : tx.createdById,
        name: tx.createdBy ? tx.createdBy.name : '',
      },
      hasReceipt: Boolean(tx.receiptKey),
    };
  }
}
