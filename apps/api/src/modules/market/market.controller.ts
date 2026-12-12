import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Query,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  marketPricesQuerySchema,
  type ApiError,
  type MarketPricesResponse,
} from '@stakeflow/shared';
import { ReadRateLimitGuard } from '../portfolio/read-rate-limit.guard.js';
import { ApiExceptionFilter } from '../transactions/api-exception.filter.js';
import { MarketService } from './market.service.js';

/** Public and read only. See README.md in this folder. */
@Controller('api/v1/market')
@UseFilters(ApiExceptionFilter)
@UseGuards(ReadRateLimitGuard)
export class MarketController {
  constructor(private readonly market: MarketService) {}

  @Get('prices')
  @Header('Cache-Control', 'no-store')
  prices(@Query() query: unknown): Promise<MarketPricesResponse> {
    const result = marketPricesQuerySchema.safeParse(query);

    if (!result.success) {
      throw new BadRequestException({
        code: 'INVALID_REQUEST',
        message: 'The request is not valid.',
        details: result.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'query',
          message: issue.message,
        })),
      } satisfies ApiError);
    }

    return this.market.getPrices(result.data);
  }
}
