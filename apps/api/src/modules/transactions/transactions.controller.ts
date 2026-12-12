import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  swapRegistrationSchema,
  transactionHashSchema,
  transactionListQuerySchema,
  type ApiError,
  type TransactionDetailResponse,
  type TransactionListResponse,
} from '@stakeflow/shared';
import type { z } from 'zod';
import { SwapIndexerService } from '../indexer/swap-indexer.service.js';
import { ReadRateLimitGuard } from '../portfolio/read-rate-limit.guard.js';
import { SwapRateLimitGuard } from '../swap/swap-rate-limit.guard.js';
import { ApiExceptionFilter } from './api-exception.filter.js';
import { TransactionsService } from './transactions.service.js';

/** Public. The only write is a swap hash, which is checked on-chain. See README.md. */
@Controller('api/v1/transactions')
@UseFilters(ApiExceptionFilter)
@UseGuards(ReadRateLimitGuard)
export class TransactionsController {
  constructor(
    private readonly transactions: TransactionsService,
    private readonly swaps: SwapIndexerService,
  ) {}

  @Post('swaps')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseGuards(SwapRateLimitGuard)
  async registerSwap(@Body() body: unknown): Promise<TransactionDetailResponse> {
    const registration = parse(swapRegistrationSchema, body, 'body');
    await this.swaps.register(registration);
    return this.detail(registration.hash);
  }

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Query() query: unknown): Promise<TransactionListResponse> {
    return this.transactions.list(parse(transactionListQuerySchema, query, 'query'));
  }

  @Get(':hash')
  @Header('Cache-Control', 'no-store')
  async detail(@Param('hash') hash: string): Promise<TransactionDetailResponse> {
    const data = await this.transactions.findByHash(parse(transactionHashSchema, hash, 'hash'));

    if (!data) {
      throw new NotFoundException({
        code: 'TRANSACTION_NOT_FOUND',
        message: 'No indexed transaction has this hash.',
      } satisfies ApiError);
    }

    return { data };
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
