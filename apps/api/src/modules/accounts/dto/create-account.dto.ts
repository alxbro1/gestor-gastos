import { IsEnum, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SplitMode } from '@gastos/shared';

export class CreateAccountDto {
  @ApiProperty({ example: 'Hogar' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ enum: SplitMode, example: SplitMode.NONE })
  @IsEnum(SplitMode)
  splitMode!: SplitMode;
}
