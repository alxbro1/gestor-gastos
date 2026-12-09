import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Currency, RateSource, TransactionType } from '@gastos/shared';

export class UpdateTransactionDto {
  @ApiPropertyOptional({ enum: TransactionType })
  @IsEnum(TransactionType)
  @IsOptional()
  type?: TransactionType;

  @ApiPropertyOptional({ example: 'Supermercado Coto' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 45000.5 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  amount?: number;

  @ApiPropertyOptional({ enum: Currency, example: Currency.ARS })
  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency;

  @ApiPropertyOptional({ example: 1250.0 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  exchangeRate?: number;

  @ApiPropertyOptional({ enum: RateSource })
  @IsEnum(RateSource)
  @IsOptional()
  rateSource?: RateSource;

  @ApiPropertyOptional({ nullable: true })
  @IsUUID()
  @IsOptional()
  categoryId?: string | null;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  paidById?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsOptional()
  occurredAt?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  receiptKey?: string | null;
}
