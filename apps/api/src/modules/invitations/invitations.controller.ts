import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InvitationDto, InvitationStatus } from '@gastos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AccountMemberGuard } from '../../common/guards/account-member.guard';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';

@ApiTags('invitations')
@ApiBearerAuth()
@Controller()
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post('accounts/:id/invitations')
  @UseGuards(AccountMemberGuard)
  async create(
    @Param('id') accountId: string,
    @CurrentUser('id') inviterId: string,
    @Body() dto: CreateInvitationDto,
  ): Promise<InvitationDto> {
    return this.invitationsService.create(accountId, inviterId, dto);
  }

  @Get('invitations')
  async list(
    @CurrentUser('id') userId: string,
    @Query('box') box: 'received' | 'sent' = 'received',
    @Query('status') status: InvitationStatus = InvitationStatus.PENDING,
  ): Promise<InvitationDto[]> {
    return this.invitationsService.list(userId, box, status);
  }

  @Post('invitations/:id/accept')
  async accept(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<InvitationDto> {
    return this.invitationsService.accept(id, userId);
  }

  @Post('invitations/:id/reject')
  async reject(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<InvitationDto> {
    return this.invitationsService.reject(id, userId);
  }

  @Post('invitations/:id/cancel')
  async cancel(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<InvitationDto> {
    return this.invitationsService.cancel(id, userId);
  }
}
