import {
  Catch,
  HttpException,
  InternalServerErrorException,
  Logger,
  type ArgumentsHost,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { ApiError } from '@stakeflow/shared';
import { describeError } from '../indexer/describe-error.js';

/** Replaces unexpected errors with the API error shape. The detail stays in the log. */
@Catch()
export class ApiExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  override catch(error: unknown, host: ArgumentsHost): void {
    if (error instanceof HttpException) return super.catch(error, host);

    this.logger.error(describeError(error));
    super.catch(
      new InternalServerErrorException({
        code: 'INTERNAL_ERROR',
        message: 'The request failed.',
      } satisfies ApiError),
      host,
    );
  }
}
