import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { RateSource, DEFAULT_RATE_SOURCE } from '@gastos/shared';
import { AccountMember } from '../../accounts/entities/account-member.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 150 })
  email!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({ length: 255 })
  passwordHash!: string;

  @Column({
    type: 'enum',
    enum: RateSource,
    default: DEFAULT_RATE_SOURCE,
  })
  preferredRateSource!: RateSource;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => AccountMember, (member) => member.user)
  memberships!: AccountMember[];
}
