import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ExchangeRateDto, RateSource } from '@gastos/shared';
import { ExchangeRatesService } from './exchange-rates.service';

@ApiTags('exchange-rates')
@ApiBearerAuth()
@Controller('exchange-rates')
export class ExchangeRatesController {
  constructor(private readonly ratesService: ExchangeRatesService) {}

  @Get('current')
  async getCurrent(
    @Query('source') source: RateSource = RateSource.BLUE,
  ): Promise<ExchangeRateDto> {
    return this.ratesService.getRate(source);
  }
}
