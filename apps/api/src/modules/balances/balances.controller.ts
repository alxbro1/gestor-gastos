import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BalancesDto } from '@gastos/shared';
import { AccountMemberGuard } from '../../common/guards/account-member.guard';
import { BalancesService } from './balances.service';
import { CreateSettlementDto } from './dto/create-settlement.dto';

@ApiTags('balances')
@ApiBearerAuth()
@Controller('accounts/:id')
@UseGuards(AccountMemberGuard)
export class BalancesController {
  constructor(private readonly balancesService: BalancesService) {}

  @Get('balances')
  async getBalances(@Param('id') accountId: string): Promise<BalancesDto> {
    return this.balancesService.getBalances(accountId);
  }

  @Post('settlements')
  async createSettlement(
    @Param('id') accountId: string,
    @Body() dto: CreateSettlementDto,
  ) {
    return this.balancesService.createSettlement(accountId, dto);
  }
}
