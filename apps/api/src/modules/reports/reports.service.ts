import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CategoryTotalDto,
  MonthlyTotalDto,
  TransactionType,
} from '@gastos/shared';
import { Transaction } from '../transactions/entities/transaction.entity';
import { AccountMember } from '../accounts/entities/account-member.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
    @InjectRepository(AccountMember)
    private readonly memberRepo: Repository<AccountMember>,
  ) {}

  async getMonthly(
    userId: string,
    accountId?: string,
    months: number = 12,
  ): Promise<MonthlyTotalDto[]> {
    let targetAccountIds: string[] = [];

    if (accountId) {
      targetAccountIds = [accountId];
    } else {
      const memberships = await this.memberRepo.find({ where: { userId } });
      targetAccountIds = memberships.map((m) => m.accountId);
    }

    if (targetAccountIds.length === 0) {
      return [];
    }

    const fromDate = new Date();
    fromDate.setMonth(fromDate.getMonth() - (months - 1));
    fromDate.setDate(1);
    const fromStr = fromDate.toISOString().slice(0, 10);

    const rows = await this.txRepo
      .createQueryBuilder('t')
      .select("DATE_FORMAT(t.occurredAt, '%Y-%m')", 'month')
      .addSelect('t.type', 'type')
      .addSelect('SUM(t.amountArsMinor)', 'total')
      .where('t.accountId IN (:...targetAccountIds)', { targetAccountIds })
      .andWhere('t.occurredAt >= :fromStr', { fromStr })
      .andWhere('t.deletedAt IS NULL')
      .groupBy("DATE_FORMAT(t.occurredAt, '%Y-%m')")
      .addGroupBy('t.type')
      .orderBy('month', 'ASC')
      .getRawMany();

    const monthMap = new Map<
      string,
      {
        income: number;
        expense: number;
        projectedIncome: number;
        debtPayable: number;
      }
    >();

    for (let i = 0; i < months; i++) {
      const d = new Date(fromDate);
      d.setMonth(d.getMonth() + i);
      const key = d.toISOString().slice(0, 7);
      monthMap.set(key, {
        income: 0,
        expense: 0,
        projectedIncome: 0,
        debtPayable: 0,
      });
    }

    for (const r of rows) {
      const entry = monthMap.get(r.month);
      if (entry) {
        if (r.type === TransactionType.INCOME) {
          entry.income += Number(r.total);
        } else if (
          r.type === TransactionType.EXPENSE ||
          r.type === TransactionType.RECURRING_EXPENSE
        ) {
          entry.expense += Number(r.total);
        } else if (r.type === TransactionType.PROJECTED_INCOME) {
          entry.projectedIncome += Number(r.total);
        } else if (r.type === TransactionType.DEBT_PAYABLE) {
          entry.debtPayable += Number(r.total);
        }
      }
    }

    const result: MonthlyTotalDto[] = [];
    for (const [month, totals] of monthMap.entries()) {
      result.push({
        month,
        incomeArsMinor: totals.income,
        expenseArsMinor: totals.expense,
        projectedIncomeArsMinor: totals.projectedIncome,
        debtPayableArsMinor: totals.debtPayable,
      });
    }

    return result;
  }

  async getByCategory(
    userId: string,
    accountId?: string,
    month?: string,
    type: TransactionType = TransactionType.EXPENSE,
  ): Promise<CategoryTotalDto[]> {
    let targetAccountIds: string[] = [];

    if (accountId) {
      targetAccountIds = [accountId];
    } else {
      const memberships = await this.memberRepo.find({ where: { userId } });
      targetAccountIds = memberships.map((m) => m.accountId);
    }

    if (targetAccountIds.length === 0) {
      return [];
    }

    const currentMonth = month || new Date().toISOString().slice(0, 7);

    const rows = await this.txRepo
      .createQueryBuilder('t')
      .leftJoin('t.category', 'cat')
      .select('t.categoryId', 'categoryId')
      .addSelect('COALESCE(cat.name, "Sin categoría")', 'name')
      .addSelect('COALESCE(cat.color, "#9ca3af")', 'color')
      .addSelect('SUM(t.amountArsMinor)', 'total')
      .where('t.accountId IN (:...targetAccountIds)', { targetAccountIds })
      .andWhere('t.type = :type', { type })
      .andWhere("DATE_FORMAT(t.occurredAt, '%Y-%m') = :currentMonth", {
        currentMonth,
      })
      .andWhere('t.deletedAt IS NULL')
      .groupBy('t.categoryId')
      .addGroupBy('cat.name')
      .addGroupBy('cat.color')
      .orderBy('total', 'DESC')
      .getRawMany();

    return rows.map((r) => ({
      categoryId: r.categoryId || null,
      name: r.name,
      color: r.color,
      totalArsMinor: Number(r.total),
    }));
  }
}
