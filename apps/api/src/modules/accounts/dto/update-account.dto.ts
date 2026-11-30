import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SplitMode } from '@gastos/shared';

export class ShareDto {
  @IsUUID()
  @IsNotEmpty()
  userId!: string;

  @IsInt()
  @Min(0)
  @Max(100)
  sharePercent!: number;
}

export class UpdateAccountDto {
  @ApiPropertyOptional({ example: 'Hogar 2' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ enum: SplitMode })
  @IsEnum(SplitMode)
  @IsOptional()
  splitMode?: SplitMode;

  @ApiPropertyOptional({ type: [ShareDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShareDto)
  @IsOptional()
  shares?: ShareDto[];
}
