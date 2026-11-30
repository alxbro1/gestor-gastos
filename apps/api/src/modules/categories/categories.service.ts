import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { CategoryDto } from '@gastos/shared';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async listForAccount(accountId: string): Promise<CategoryDto[]> {
    const categories = await this.categoryRepo.find({
      where: [{ accountId: IsNull() }, { accountId }],
      order: { name: 'ASC' },
    });
    return categories.map((c) => this.toDto(c));
  }

  async createForAccount(
    accountId: string,
    dto: CreateCategoryDto,
  ): Promise<CategoryDto> {
    const category = await this.categoryRepo.save(
      this.categoryRepo.create({
        name: dto.name,
        type: dto.type,
        color: dto.color,
        accountId,
      }),
    );
    return this.toDto(category);
  }

  toDto(cat: Category): CategoryDto {
    return {
      id: cat.id,
      name: cat.name,
      type: cat.type,
      color: cat.color,
      accountId: cat.accountId,
    };
  }
}
