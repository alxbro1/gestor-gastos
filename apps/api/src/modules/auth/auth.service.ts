import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import {
  AccountKind,
  AuthResponse,
  DEFAULT_RATE_SOURCE,
  MemberRole,
  SplitMode,
  UserDto,
} from '@gastos/shared';
import { User } from '../users/entities/user.entity';
import { Account } from '../accounts/entities/account.entity';
import { AccountMember } from '../accounts/entities/account-member.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountMember)
    private readonly memberRepo: Repository<AccountMember>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const existing = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.userRepo.save(
      this.userRepo.create({
        name: dto.name,
        email: dto.email.toLowerCase(),
        passwordHash,
        preferredRateSource: DEFAULT_RATE_SOURCE,
      }),
    );

    const personalAccount = await this.accountRepo.save(
      this.accountRepo.create({
        name: `Cuenta Personal (${user.name})`,
        kind: AccountKind.PERSONAL,
        splitMode: SplitMode.NONE,
        ownerId: user.id,
      }),
    );

    await this.memberRepo.save(
      this.memberRepo.create({
        accountId: personalAccount.id,
        userId: user.id,
        role: MemberRole.OWNER,
      }),
    );

    const userDto = this.toUserDto(user);
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return { accessToken, user: userDto };
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const userDto = this.toUserDto(user);
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return { accessToken, user: userDto };
  }

  toUserDto(user: User): UserDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      preferredRateSource: user.preferredRateSource,
    };
  }
}
