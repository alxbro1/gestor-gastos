import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AccountDto,
  AccountKind,
  MemberRole,
  SplitMode,
} from '@gastos/shared';
import { Account } from './entities/account.entity';
import { AccountMember } from './entities/account-member.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountMember)
    private readonly memberRepo: Repository<AccountMember>,
  ) {}

  async listForUser(userId: string): Promise<AccountDto[]> {
    const memberships = await this.memberRepo.find({
      where: { userId },
      relations: ['account', 'account.members', 'account.members.user'],
    });

    const accounts = memberships.map((m) => m.account);
    accounts.sort((a, b) => {
      if (a.kind === AccountKind.PERSONAL && b.kind !== AccountKind.PERSONAL) return -1;
      if (b.kind === AccountKind.PERSONAL && a.kind !== AccountKind.PERSONAL) return 1;
      return a.name.localeCompare(b.name);
    });

    return accounts.map((acc) => this.toDto(acc));
  }

  async getById(id: string): Promise<AccountDto> {
    const account = await this.accountRepo.findOne({
      where: { id },
      relations: ['members', 'members.user'],
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    return this.toDto(account);
  }

  async create(userId: string, dto: CreateAccountDto): Promise<AccountDto> {
    const account = await this.accountRepo.save(
      this.accountRepo.create({
        name: dto.name,
        kind: AccountKind.SHARED,
        splitMode: dto.splitMode,
        ownerId: userId,
      }),
    );

    await this.memberRepo.save(
      this.memberRepo.create({
        accountId: account.id,
        userId,
        role: MemberRole.OWNER,
      }),
    );

    return this.getById(account.id);
  }

  async update(accountId: string, userId: string, dto: UpdateAccountDto): Promise<AccountDto> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId },
      relations: ['members'],
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }

    if (account.ownerId !== userId) {
      throw new ForbiddenException('Only the owner can update the account');
    }

    if (account.kind === AccountKind.PERSONAL && dto.splitMode && dto.splitMode !== SplitMode.NONE) {
      throw new BadRequestException('Personal accounts cannot change split mode');
    }

    if (dto.name !== undefined) account.name = dto.name;
    if (dto.splitMode !== undefined) account.splitMode = dto.splitMode;

    if (dto.shares && dto.shares.length > 0) {
      const sum = dto.shares.reduce((acc, s) => acc + s.sharePercent, 0);
      if (sum !== 100) {
        throw new BadRequestException('Share percentages must sum to 100');
      }

      for (const share of dto.shares) {
        await this.memberRepo.update(
          { accountId, userId: share.userId },
          { sharePercent: share.sharePercent },
        );
      }
    }

    await this.accountRepo.save(account);
    return this.getById(accountId);
  }

  async delete(accountId: string, userId: string): Promise<void> {
    const account = await this.accountRepo.findOne({ where: { id: accountId } });
    if (!account) {
      throw new NotFoundException('Account not found');
    }

    if (account.kind === AccountKind.PERSONAL) {
      throw new BadRequestException('Personal accounts cannot be deleted');
    }

    if (account.ownerId !== userId) {
      throw new ForbiddenException('Only the owner can delete the account');
    }

    await this.accountRepo.delete(accountId);
  }

  async removeMember(accountId: string, requesterId: string, targetUserId: string): Promise<void> {
    const account = await this.accountRepo.findOne({ where: { id: accountId } });
    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const isOwner = account.ownerId === requesterId;
    const isSelf = requesterId === targetUserId;

    if (!isOwner && !isSelf) {
      throw new ForbiddenException('Cannot remove this member');
    }

    if (targetUserId === account.ownerId) {
      throw new BadRequestException('Owner cannot be removed from the account');
    }

    await this.memberRepo.delete({ accountId, userId: targetUserId });
  }

  toDto(account: Account): AccountDto {
    return {
      id: account.id,
      name: account.name,
      kind: account.kind,
      splitMode: account.splitMode,
      ownerId: account.ownerId,
      members: (account.members || []).map((m) => ({
        userId: m.userId,
        name: m.user ? m.user.name : '',
        email: m.user ? m.user.email : '',
        role: m.role,
        sharePercent: m.sharePercent,
      })),
    };
  }
}
