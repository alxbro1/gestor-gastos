import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BalancesDto,
  MemberBalanceDto,
  SplitMode,
  TransactionType,
} from '@gastos/shared';
import { toMinor } from '../../common/money/money';
import { Account } from '../accounts/entities/account.entity';
import { Transaction } from '../transactions/entities/transaction.entity';
import { TransactionSplit } from '../transactions/entities/transaction-split.entity';
import { Settlement } from './entities/settlement.entity';
import { CreateSettlementDto } from './dto/create-settlement.dto';
import { calculateSuggestedTransfers } from './transfer-optimizer';

@Injectable()
export class BalancesService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
    @InjectRepository(TransactionSplit)
    private readonly splitRepo: Repository<TransactionSplit>,
    @InjectRepository(Settlement)
    private readonly settlementRepo: Repository<Settlement>,
  ) {}

  async getBalances(accountId: string): Promise<BalancesDto> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId },
      relations: ['members', 'members.user'],
    });
    if (!account) throw new NotFoundException('Account not found');

    if (account.splitMode === SplitMode.NONE) {
      throw new BadRequestException('Balances are only available for shared accounts with splitting');
    }

    const paidRows = await this.txRepo
      .createQueryBuilder('t')
      .select('t.paidById', 'userId')
      .addSelect('SUM(t.amountArsMinor)', 'totalPaid')
      .where('t.accountId = :accountId', { accountId })
      .andWhere('t.type IN (:...expenseTypes)', {
        expenseTypes: [TransactionType.EXPENSE, TransactionType.RECURRING_EXPENSE],
      })
      .groupBy('t.paidById')
      .getRawMany();

    const owedRows = await this.splitRepo
      .createQueryBuilder('s')
      .innerJoin('s.transaction', 't')
      .select('s.userId', 'userId')
      .addSelect('SUM(s.amountArsMinor)', 'totalOwed')
      .where('t.accountId = :accountId', { accountId })
      .andWhere('t.deletedAt IS NULL')
      .groupBy('s.userId')
      .getRawMany();

    const settlementsSent = await this.settlementRepo
      .createQueryBuilder('st')
      .select('st.fromUserId', 'userId')
      .addSelect('SUM(st.amountArsMinor)', 'totalSent')
      .where('st.accountId = :accountId', { accountId })
      .groupBy('st.fromUserId')
      .getRawMany();

    const settlementsReceived = await this.settlementRepo
      .createQueryBuilder('st')
      .select('st.toUserId', 'userId')
      .addSelect('SUM(st.amountArsMinor)', 'totalReceived')
      .where('st.accountId = :accountId', { accountId })
      .groupBy('st.toUserId')
      .getRawMany();

    const paidMap = new Map(paidRows.map((r) => [r.userId, Number(r.totalPaid)]));
    const owedMap = new Map(owedRows.map((r) => [r.userId, Number(r.totalOwed)]));
    const sentMap = new Map(settlementsSent.map((r) => [r.userId, Number(r.totalSent)]));
    const receivedMap = new Map(
      settlementsReceived.map((r) => [r.userId, Number(r.totalReceived)]),
    );

    const members: MemberBalanceDto[] = account.members.map((m) => {
      const paid = paidMap.get(m.userId) || 0;
      const owed = owedMap.get(m.userId) || 0;
      const sent = sentMap.get(m.userId) || 0;
      const received = receivedMap.get(m.userId) || 0;

      const balanceArsMinor = paid - owed + sent - received;

      return {
        userId: m.userId,
        name: m.user ? m.user.name : '',
        paidArsMinor: paid,
        owedArsMinor: owed,
        balanceArsMinor,
      };
    });

    const suggestedTransfers = calculateSuggestedTransfers(members);

    return { members, suggestedTransfers };
  }

  async createSettlement(
    accountId: string,
    dto: CreateSettlementDto,
  ): Promise<Settlement> {
    const amountArsMinor = toMinor(dto.amount);
    const today = new Date().toISOString().slice(0, 10);

    const settlement = this.settlementRepo.create({
      accountId,
      fromUserId: dto.fromUserId,
      toUserId: dto.toUserId,
      amountArsMinor,
      settledAt: today,
    });

    return this.settlementRepo.save(settlement);
  }
}
