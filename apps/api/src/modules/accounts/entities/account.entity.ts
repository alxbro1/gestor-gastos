import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { AccountKind, SplitMode } from '@gastos/shared';
import { User } from '../../users/entities/user.entity';
import { AccountMember } from './account-member.entity';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({
    type: 'enum',
    enum: AccountKind,
  })
  kind!: AccountKind;

  @Column({
    type: 'enum',
    enum: SplitMode,
    default: SplitMode.NONE,
  })
  splitMode!: SplitMode;

  @Column({ type: 'uuid' })
  ownerId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'ownerId' })
  owner!: User;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => AccountMember, (member) => member.account, { cascade: true })
  members!: AccountMember[];
}
