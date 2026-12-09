import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Currency, RateSource, TransactionType } from '@gastos/shared';
import { bigintTransformer } from '../../../common/transformers/bigint.transformer';
import { Account } from '../../accounts/entities/account.entity';
import { Category } from '../../categories/entities/category.entity';
import { User } from '../../users/entities/user.entity';
import { TransactionSplit } from './transaction-split.entity';

@Entity('transactions')
@Index('IDX_transactions_account_occurred_created_id', [
  'accountId',
  'occurredAt',
  'createdAt',
  'id',
])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  accountId!: string;

  @Column({ type: 'uuid' })
  createdById!: string;

  @Column({ type: 'uuid' })
  paidById!: string;

  @Column({ type: 'uuid', nullable: true })
  categoryId!: string | null;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  type!: TransactionType;

  @Column({ length: 200 })
  description!: string;

  @Column({
    type: 'bigint',
    transformer: bigintTransformer,
  })
  amountMinor!: number;

  @Column({
    type: 'enum',
    enum: Currency,
  })
  currency!: Currency;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 1.0,
    transformer: {
      to: (v: number) => v,
      from: (v: string) => Number(v),
    },
  })
  exchangeRate!: number;

  @Column({
    type: 'enum',
    enum: RateSource,
    nullable: true,
  })
  rateSource!: RateSource | null;

  @Column({
    type: 'bigint',
    transformer: bigintTransformer,
  })
  amountArsMinor!: number;

  @Column({ type: 'date' })
  occurredAt!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  receiptKey!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn()
  deletedAt!: Date | null;

  @ManyToOne(() => Account, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accountId' })
  account!: Account;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdById' })
  createdBy!: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'paidById' })
  paidBy!: User;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'categoryId' })
  category!: Category | null;

  @OneToMany(() => TransactionSplit, (split) => split.transaction, { cascade: true })
  splits!: TransactionSplit[];
}
