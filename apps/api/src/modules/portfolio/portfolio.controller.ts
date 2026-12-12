import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Query,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  portfolioHistoryQuerySchema,
  trackWalletBodySchema,
  type ApiError,
  type PortfolioHistoryResponse,
  type TrackWalletResponse,
} from '@stakeflow/shared';
import type { z } from 'zod';
import { ApiExceptionFilter } from '../transactions/api-exception.filter.js';
import { PortfolioHistoryService } from './portfolio-history.service.js';
import { RateLimitGuard } from './rate-limit.guard.js';
import { ReadRateLimitGuard } from './read-rate-limit.guard.js';

/** Public. The only write is a wallet registration. See README.md in this folder. */
@Controller('api/v1/portfolio')
@UseFilters(ApiExceptionFilter)
@UseGuards(ReadRateLimitGuard)
export class PortfolioController {
  constructor(private readonly portfolio: PortfolioHistoryService) {}

  @Get('history')
  @Header('Cache-Control', 'no-store')
  history(@Query() query: unknown): Promise<PortfolioHistoryResponse> {
    return this.portfolio.history(parse(portfolioHistoryQuerySchema, query, 'query'));
  }

  @Post('wallets')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @Header('Cache-Control', 'no-store')
  track(@Body() body: unknown): Promise<TrackWalletResponse> {
    return this.portfolio.track(parse(trackWalletBodySchema, body, 'body'));
  }
}

function parse<T extends z.ZodType>(schema: T, value: unknown, name: string): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  throw new BadRequestException({
    code: 'INVALID_REQUEST',
    message: 'The request is not valid.',
    details: result.error.issues.map((issue) => ({
      field: issue.path.join('.') || name,
      message: issue.message,
    })),
  } satisfies ApiError);
}
