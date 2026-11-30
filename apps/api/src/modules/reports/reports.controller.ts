import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  CategoryTotalDto,
  MonthlyTotalDto,
  TransactionType,
} from '@gastos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('monthly')
  async getMonthly(
    @CurrentUser('id') userId: string,
    @Query('accountId') accountId?: string,
    @Query('months') months: number = 12,
  ): Promise<MonthlyTotalDto[]> {
    return this.reportsService.getMonthly(userId, accountId, Number(months) || 12);
  }

  @Get('by-category')
  async getByCategory(
    @CurrentUser('id') userId: string,
    @Query('accountId') accountId?: string,
    @Query('month') month?: string,
    @Query('type') type: TransactionType = TransactionType.EXPENSE,
  ): Promise<CategoryTotalDto[]> {
    return this.reportsService.getByCategory(userId, accountId, month, type);
  }
}
