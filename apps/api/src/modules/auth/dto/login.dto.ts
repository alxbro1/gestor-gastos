import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'alex@gastos.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'gastos123' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
