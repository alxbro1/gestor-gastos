import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { MemberRole } from '@gastos/shared';
import { User } from '../../users/entities/user.entity';
import { Account } from './account.entity';

@Entity('account_members')
export class AccountMember {
  @PrimaryColumn({ type: 'uuid' })
  accountId!: string;

  @PrimaryColumn({ type: 'uuid' })
  @Index()
  userId!: string;

  @Column({
    type: 'enum',
    enum: MemberRole,
    default: MemberRole.MEMBER,
  })
  role!: MemberRole;

  @Column({ type: 'int', nullable: true })
  sharePercent!: number | null;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Account, (account) => account.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accountId' })
  account!: Account;

  @ManyToOne(() => User, (user) => user.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;
}
