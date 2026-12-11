import {
  BadRequestException,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Query,
  UseFilters,
} from '@nestjs/common';
import {
  transactionHashSchema,
  transactionListQuerySchema,
  type ApiError,
  type TransactionDetailResponse,
  type TransactionListResponse,
} from '@stakeflow/shared';
import type { z } from 'zod';
import { ApiExceptionFilter } from './api-exception.filter.js';
import { TransactionsService } from './transactions.service.js';

/** Public and read only. See README.md in this folder. */
@Controller('api/v1/transactions')
@UseFilters(ApiExceptionFilter)
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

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
