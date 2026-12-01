import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CreateTransactionDto } from './create-transaction.dto';

export const MAX_BULK_TRANSACTIONS = 500;

export class CreateBulkTransactionsDto {
  @ApiProperty({ type: [CreateTransactionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_BULK_TRANSACTIONS)
  @ValidateNested({ each: true })
  @Type(() => CreateTransactionDto)
  items!: CreateTransactionDto[];
}
