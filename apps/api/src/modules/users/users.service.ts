import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserDto } from '@gastos/shared';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateMe(userId: string, dto: UpdateUserDto): Promise<UserDto> {
    const user = await this.findById(userId);
    if (dto.name !== undefined) user.name = dto.name;
    if (dto.preferredRateSource !== undefined) {
      user.preferredRateSource = dto.preferredRateSource;
    }
    const updated = await this.userRepo.save(user);
    return this.toDto(updated);
  }

  toDto(user: User): UserDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      preferredRateSource: user.preferredRateSource,
    };
  }
}
