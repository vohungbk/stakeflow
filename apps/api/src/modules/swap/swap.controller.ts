import {
  BadRequestException,
  Body,
  Controller,
  Header,
  HttpCode,
  Post,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  swapApprovalRequestSchema,
  swapQuoteRequestSchema,
  swapTransactionRequestSchema,
  type ApiError,
  type SwapApproval,
  type SwapQuote,
  type SwapTransaction,
} from '@stakeflow/shared';
import type { z } from 'zod';
import { ApiExceptionFilter } from '../transactions/api-exception.filter.js';
import { SwapRateLimitGuard } from './swap-rate-limit.guard.js';
import { SwapService } from './swap.service.js';

/** Public. POST, because the bodies hold a wallet address. See README.md in this folder. */
@Controller('api/v1/swap')
@UseFilters(ApiExceptionFilter)
@UseGuards(SwapRateLimitGuard)
export class SwapController {
  constructor(private readonly swaps: SwapService) {}

  @Post('quote')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  quote(@Body() body: unknown): Promise<SwapQuote> {
    return this.swaps.quote(parse(swapQuoteRequestSchema, body));
  }

  @Post('approval')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  approval(@Body() body: unknown): Promise<SwapApproval> {
    return this.swaps.approval(parse(swapApprovalRequestSchema, body));
  }

  @Post('transaction')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  transaction(@Body() body: unknown): Promise<SwapTransaction> {
    return this.swaps.transaction(parse(swapTransactionRequestSchema, body));
  }
}

function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  throw new BadRequestException({
    code: 'INVALID_REQUEST',
    message: 'The request is not valid.',
    details: result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    })),
  } satisfies ApiError);
}
