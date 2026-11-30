import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { bigintTransformer } from '../../../common/transformers/bigint.transformer';
import { User } from '../../users/entities/user.entity';
import { Transaction } from './transaction.entity';

@Entity('transaction_splits')
export class TransactionSplit {
  @PrimaryColumn({ type: 'uuid' })
  transactionId!: string;

  @PrimaryColumn({ type: 'uuid' })
  userId!: string;

  @Column({
    type: 'bigint',
    transformer: bigintTransformer,
  })
  amountArsMinor!: number;

  @ManyToOne(() => Transaction, (transaction) => transaction.splits, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transactionId' })
  transaction!: Transaction;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;
}
