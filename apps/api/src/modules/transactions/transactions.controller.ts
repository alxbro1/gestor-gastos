import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CursorPage, TransactionDto } from '@gastos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AccountMemberGuard } from '../../common/guards/account-member.guard';
import { User } from '../users/entities/user.entity';
import { TransactionsService } from './transactions.service';
import { CreateBulkTransactionsDto } from './dto/create-bulk-transactions.dto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { ListTransactionsQueryDto } from './dto/list-transactions-query.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';

@ApiTags('transactions')
@ApiBearerAuth()
@Controller('accounts/:id/transactions')
@UseGuards(AccountMemberGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  async list(
    @Param('id') accountId: string,
    @Query() query: ListTransactionsQueryDto,
  ): Promise<CursorPage<TransactionDto>> {
    return this.transactionsService.list(accountId, query);
  }

  @Post()
  async create(
    @Param('id') accountId: string,
    @CurrentUser() user: User,
    @Body() dto: CreateTransactionDto,
  ): Promise<TransactionDto> {
    return this.transactionsService.create(accountId, user, dto);
  }

  @Post('bulk')
  async createBulk(
    @Param('id') accountId: string,
    @CurrentUser() user: User,
    @Body() dto: CreateBulkTransactionsDto,
  ): Promise<{ count: number }> {
    return this.transactionsService.createBulk(accountId, user, dto);
  }

  @Patch(':txId')
  async update(
    @Param('id') accountId: string,
    @Param('txId') txId: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateTransactionDto,
  ): Promise<TransactionDto> {
    return this.transactionsService.update(accountId, txId, user, dto);
  }

  @Delete(':txId')
  async delete(
    @Param('id') accountId: string,
    @Param('txId') txId: string,
  ): Promise<{ success: boolean }> {
    await this.transactionsService.delete(accountId, txId);
    return { success: true };
  }
}
