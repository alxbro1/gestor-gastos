import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Alex' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'alex@gastos.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'gastos123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;
}
