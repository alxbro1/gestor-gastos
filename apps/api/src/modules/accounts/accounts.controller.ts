import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AccountDto } from '@gastos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AccountMemberGuard } from '../../common/guards/account-member.guard';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

@ApiTags('accounts')
@ApiBearerAuth()
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  async list(@CurrentUser('id') userId: string): Promise<AccountDto[]> {
    return this.accountsService.listForUser(userId);
  }

  @Post()
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateAccountDto,
  ): Promise<AccountDto> {
    return this.accountsService.create(userId, dto);
  }

  @Get(':id')
  @UseGuards(AccountMemberGuard)
  async get(@Param('id') id: string): Promise<AccountDto> {
    return this.accountsService.getById(id);
  }

  @Patch(':id')
  @UseGuards(AccountMemberGuard)
  async update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAccountDto,
  ): Promise<AccountDto> {
    return this.accountsService.update(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(AccountMemberGuard)
  async delete(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<{ success: boolean }> {
    await this.accountsService.delete(id, userId);
    return { success: true };
  }

  @Delete(':id/members/:userId')
  @UseGuards(AccountMemberGuard)
  async removeMember(
    @Param('id') accountId: string,
    @Param('userId') targetUserId: string,
    @CurrentUser('id') requesterId: string,
  ): Promise<{ success: boolean }> {
    await this.accountsService.removeMember(accountId, requesterId, targetUserId);
    return { success: true };
  }
}
