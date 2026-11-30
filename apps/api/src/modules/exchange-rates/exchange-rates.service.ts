import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ExchangeRateDto, RateSource } from '@gastos/shared';

interface CachedRate {
  rate: ExchangeRateDto;
  expiresAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;

@Injectable()
export class ExchangeRatesService {
  private cache = new Map<RateSource, CachedRate>();
  private staleBackup = new Map<RateSource, ExchangeRateDto>();

  async getRate(source: RateSource = RateSource.BLUE): Promise<ExchangeRateDto> {
    const cached = this.cache.get(source);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.rate;
    }

    try {
      const response = await fetch(`https://dolarapi.com/v1/dolares/${source}`);
      if (!response.ok) {
        throw new Error(`DolarApi responded with status ${response.status}`);
      }
      const data = await response.json();
      const rateDto: ExchangeRateDto = {
        source,
        buy: Number(data.compra),
        sell: Number(data.venta),
        updatedAt: data.fechaActualizacion,
      };

      this.cache.set(source, {
        rate: rateDto,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      this.staleBackup.set(source, rateDto);
      return rateDto;
    } catch {
      const stale = this.staleBackup.get(source);
      if (stale) {
        return stale;
      }
      throw new ServiceUnavailableException('Exchange rate service unavailable');
    }
  }
}
