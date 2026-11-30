import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AccountKind,
  InvitationDto,
  InvitationStatus,
  MemberRole,
} from '@gastos/shared';
import { Invitation } from './entities/invitation.entity';
import { Account } from '../accounts/entities/account.entity';
import { AccountMember } from '../accounts/entities/account-member.entity';
import { User } from '../users/entities/user.entity';
import { CreateInvitationDto } from './dto/create-invitation.dto';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(Invitation)
    private readonly invitationRepo: Repository<Invitation>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountMember)
    private readonly memberRepo: Repository<AccountMember>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async create(
    accountId: string,
    inviterId: string,
    dto: CreateInvitationDto,
  ): Promise<InvitationDto> {
    const account = await this.accountRepo.findOne({ where: { id: accountId } });
    if (!account) {
      throw new NotFoundException('Account not found');
    }

    if (account.kind === AccountKind.PERSONAL) {
      throw new BadRequestException('Cannot invite users to personal accounts');
    }

    const invitee = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (!invitee) {
      throw new NotFoundException('User with this email is not registered');
    }

    if (invitee.id === inviterId) {
      throw new BadRequestException('Cannot invite yourself');
    }

    const existingMember = await this.memberRepo.findOne({
      where: { accountId, userId: invitee.id },
    });
    if (existingMember) {
      throw new ConflictException('User is already a member of this account');
    }

    const pending = await this.invitationRepo.findOne({
      where: {
        accountId,
        inviteeId: invitee.id,
        status: InvitationStatus.PENDING,
      },
    });
    if (pending) {
      throw new ConflictException('Pending invitation already exists for this user');
    }

    const invitation = await this.invitationRepo.save(
      this.invitationRepo.create({
        accountId,
        inviterId,
        inviteeId: invitee.id,
        status: InvitationStatus.PENDING,
      }),
    );

    return this.getById(invitation.id);
  }

  async list(
    userId: string,
    box: 'received' | 'sent' = 'received',
    status: InvitationStatus = InvitationStatus.PENDING,
  ): Promise<InvitationDto[]> {
    const where =
      box === 'received'
        ? { inviteeId: userId, status }
        : { inviterId: userId, status };

    const items = await this.invitationRepo.find({
      where,
      relations: ['account', 'inviter', 'invitee'],
      order: { createdAt: 'DESC' },
    });

    return items.map((inv) => this.toDto(inv));
  }

  async getById(id: string): Promise<InvitationDto> {
    const inv = await this.invitationRepo.findOne({
      where: { id },
      relations: ['account', 'inviter', 'invitee'],
    });
    if (!inv) {
      throw new NotFoundException('Invitation not found');
    }
    return this.toDto(inv);
  }

  async accept(id: string, userId: string): Promise<InvitationDto> {
    const inv = await this.invitationRepo.findOne({
      where: { id },
      relations: ['account', 'inviter', 'invitee'],
    });
    if (!inv) throw new NotFoundException('Invitation not found');
    if (inv.inviteeId !== userId) {
      throw new ForbiddenException('Not your invitation');
    }
    if (inv.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is not pending');
    }

    inv.status = InvitationStatus.ACCEPTED;
    await this.invitationRepo.save(inv);

    const isMember = await this.memberRepo.findOne({
      where: { accountId: inv.accountId, userId },
    });
    if (!isMember) {
      await this.memberRepo.save(
        this.memberRepo.create({
          accountId: inv.accountId,
          userId,
          role: MemberRole.MEMBER,
        }),
      );
    }

    return this.toDto(inv);
  }

  async reject(id: string, userId: string): Promise<InvitationDto> {
    const inv = await this.invitationRepo.findOne({
      where: { id },
      relations: ['account', 'inviter', 'invitee'],
    });
    if (!inv) throw new NotFoundException('Invitation not found');
    if (inv.inviteeId !== userId) {
      throw new ForbiddenException('Not your invitation');
    }
    if (inv.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is not pending');
    }

    inv.status = InvitationStatus.REJECTED;
    await this.invitationRepo.save(inv);
    return this.toDto(inv);
  }

  async cancel(id: string, userId: string): Promise<InvitationDto> {
    const inv = await this.invitationRepo.findOne({
      where: { id },
      relations: ['account', 'inviter', 'invitee'],
    });
    if (!inv) throw new NotFoundException('Invitation not found');
    if (inv.inviterId !== userId) {
      throw new ForbiddenException('Only the inviter can cancel');
    }
    if (inv.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is not pending');
    }

    inv.status = InvitationStatus.CANCELLED;
    await this.invitationRepo.save(inv);
    return this.toDto(inv);
  }

  toDto(inv: Invitation): InvitationDto {
    return {
      id: inv.id,
      status: inv.status,
      account: { id: inv.account.id, name: inv.account.name },
      inviter: {
        id: inv.inviter.id,
        name: inv.inviter.name,
        email: inv.inviter.email,
      },
      invitee: {
        id: inv.invitee.id,
        name: inv.invitee.name,
        email: inv.invitee.email,
      },
      createdAt: inv.createdAt.toISOString(),
    };
  }
}
