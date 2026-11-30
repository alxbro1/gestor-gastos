import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CategoryDto } from '@gastos/shared';
import { AccountMemberGuard } from '../../common/guards/account-member.guard';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@ApiTags('categories')
@ApiBearerAuth()
@Controller('accounts/:id/categories')
@UseGuards(AccountMemberGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async list(@Param('id') accountId: string): Promise<CategoryDto[]> {
    return this.categoriesService.listForAccount(accountId);
  }

  @Post()
  async create(
    @Param('id') accountId: string,
    @Body() dto: CreateCategoryDto,
  ): Promise<CategoryDto> {
    return this.categoriesService.createForAccount(accountId, dto);
  }
}
