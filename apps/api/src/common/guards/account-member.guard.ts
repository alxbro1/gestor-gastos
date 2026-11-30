import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountMember } from '../../modules/accounts/entities/account-member.entity';
import { Account } from '../../modules/accounts/entities/account.entity';

@Injectable()
export class AccountMemberGuard implements CanActivate {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountMember)
    private readonly memberRepo: Repository<AccountMember>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;
    const accountId = request.params?.id || request.params?.accountId;

    if (!userId) {
      throw new ForbiddenException('User is not authenticated');
    }

    if (!accountId) {
      return true;
    }

    const account = await this.accountRepo.findOne({ where: { id: accountId } });
    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const member = await this.memberRepo.findOne({
      where: { accountId, userId },
    });

    if (!member) {
      throw new ForbiddenException('User is not a member of this account');
    }

    request.account = account;
    request.accountMember = member;
    return true;
  }
}
