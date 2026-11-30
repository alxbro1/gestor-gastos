import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { RateSource } from '@gastos/shared';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Alex Sauro' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ enum: RateSource, example: RateSource.BLUE })
  @IsEnum(RateSource)
  @IsOptional()
  preferredRateSource?: RateSource;
}
