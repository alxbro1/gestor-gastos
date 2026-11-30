import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PresignedUploadDto } from '@gastos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { FilesService } from './files.service';
import { PresignUploadDto } from './dto/presign-upload.dto';

@ApiTags('files')
@ApiBearerAuth()
@Controller('files/receipts')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('presign')
  async presign(
    @CurrentUser('id') userId: string,
    @Body() dto: PresignUploadDto,
  ): Promise<PresignedUploadDto> {
    return this.filesService.getPresignedUpload(userId, dto);
  }

  @Get('url')
  async getUrl(
    @CurrentUser('id') userId: string,
    @Query('key') key: string,
  ): Promise<{ url: string }> {
    return this.filesService.getPresignedDownload(userId, key);
  }
}
