import { ExchangeRatesService } from './exchange-rates.service';
import { RateSource } from '@gastos/shared';

describe('ExchangeRatesService', () => {
  let service: ExchangeRatesService;

  beforeEach(() => {
    service = new ExchangeRatesService();
  });

  it('serves stale rate when fetch fails if backup exists', async () => {
    const mockRate = {
      source: RateSource.BLUE,
      compra: 1200,
      venta: 1250,
      fechaActualizacion: new Date().toISOString(),
    };

    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => mockRate,
    } as unknown as Response);

    const first = await service.getRate(RateSource.BLUE);
    expect(first.sell).toBe(1250);

    global.fetch = jest.fn().mockRejectedValueOnce(new Error('Network error'));
    (service as unknown as { cache: Map<unknown, unknown> }).cache.clear();

    const second = await service.getRate(RateSource.BLUE);
    expect(second.sell).toBe(1250);
  });
});
