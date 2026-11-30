import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { PresignedUploadDto } from '@gastos/shared';
import { Transaction } from '../transactions/entities/transaction.entity';
import { AccountMember } from '../accounts/entities/account-member.entity';
import { PresignUploadDto } from './dto/presign-upload.dto';

@Injectable()
export class FilesService {
  private s3Client: S3Client;
  private bucket: string;

  constructor(
    config: ConfigService,
    @InjectRepository(Transaction)
    private readonly txRepo: Repository<Transaction>,
    @InjectRepository(AccountMember)
    private readonly memberRepo: Repository<AccountMember>,
  ) {
    const region = config.get<string>('AWS_REGION') || 'us-east-1';
    const accessKeyId = config.get<string>('AWS_ACCESS_KEY_ID') || '';
    const secretAccessKey = config.get<string>('AWS_SECRET_ACCESS_KEY') || '';
    this.bucket = config.get<string>('S3_BUCKET') || 'receipts';

    this.s3Client = new S3Client({
      region,
      credentials:
        accessKeyId && secretAccessKey
          ? { accessKeyId, secretAccessKey }
          : undefined,
    });
  }

  async getPresignedUpload(
    userId: string,
    dto: PresignUploadDto,
  ): Promise<PresignedUploadDto> {
    const key = `receipts/${userId}/${randomUUID()}`;
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: dto.contentType,
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: 3600,
    });
    return { uploadUrl, key };
  }

  async getPresignedDownload(userId: string, key: string): Promise<{ url: string }> {
    if (!key.startsWith(`receipts/${userId}/`)) {
      const tx = await this.txRepo.findOne({ where: { receiptKey: key } });
      if (!tx) {
        throw new NotFoundException('Receipt not found');
      }
      const isMember = await this.memberRepo.findOne({
        where: { accountId: tx.accountId, userId },
      });
      if (!isMember) {
        throw new ForbiddenException('Cannot access this receipt');
      }
    }

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    const url = await getSignedUrl(this.s3Client, command, { expiresIn: 3600 });
    return { url };
  }
}
