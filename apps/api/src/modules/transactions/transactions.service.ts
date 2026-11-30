import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { ListTransactionsQueryDto } from './dto/list-transactions-query.dto';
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
      const { occurredAt, id } = decodeCursor(query.cursor);
      qb.andWhere(
        '(t.occurredAt < :occurredAt OR (t.occurredAt = :occurredAt AND t.id < :id))',
        { occurredAt, id },
      );
    }

    qb.orderBy('t.occurredAt', 'DESC').addOrderBy('t.id', 'DESC').take(limit + 1);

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
    const account = await this.accountRepo.findOne({
      where: { id: accountId },
      relations: ['members'],
    });
    if (!account) throw new NotFoundException('Account not found');

    const paidById = dto.paidById || currentUser.id;
    const isMember = account.members.some((m) => m.userId === paidById);
    if (!isMember) {
      throw new ForbiddenException('Payer is not a member of the account');
    }

    const amountMinor = toMinor(dto.amount);
    let exchangeRate = dto.exchangeRate;
    let rateSource = dto.rateSource ?? null;

    if (dto.currency === Currency.USD) {
      if (exchangeRate) {
        rateSource = RateSource.MANUAL;
      } else {
        const source = currentUser.preferredRateSource || RateSource.BLUE;
        try {
          const rateData = await this.ratesService.getRate(source);
          exchangeRate = rateData.sell;
          rateSource = source;
        } catch {
          throw new UnprocessableEntityException(
            'Unable to fetch exchange rate. Please specify an exchange rate manually.',
          );
        }
      }
    } else {
      exchangeRate = 1.0;
      rateSource = null;
    }

    const amountArsMinor =
      dto.currency === Currency.USD
        ? convertToArsMinor(amountMinor, exchangeRate)
        : amountMinor;

    const tx = this.txRepo.create({
      accountId,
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

    const savedTx = await this.txRepo.save(tx);

    const isExpenseType =
      savedTx.type === TransactionType.EXPENSE ||
      savedTx.type === TransactionType.RECURRING_EXPENSE;

    if (isExpenseType) {
      const splits = calculateSplits(account.splitMode, account.members, amountArsMinor);
      if (splits.length > 0) {
        await this.splitRepo.save(
          splits.map((s) =>
            this.splitRepo.create({
              transactionId: savedTx.id,
              userId: s.userId,
              amountArsMinor: s.amountArsMinor,
            }),
          ),
        );
      }
    }

    return this.getById(savedTx.id);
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
