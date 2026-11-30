import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateInvitationDto {
  @ApiProperty({ example: 'pareja@gastos.local' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}
