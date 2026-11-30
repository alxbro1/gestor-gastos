import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TransactionType } from '@gastos/shared';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Mascotas' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiProperty({ enum: TransactionType, example: TransactionType.EXPENSE })
  @IsEnum(TransactionType)
  type!: TransactionType;

  @ApiProperty({ example: '#6366f1' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  color!: string;
}
