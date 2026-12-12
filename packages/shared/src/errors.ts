import { z } from 'zod';

export const apiErrorCodeSchema = z.enum([
  'INVALID_REQUEST',
  'TRANSACTION_NOT_FOUND',
  'UNSUPPORTED_ASSET',
  'UNSUPPORTED_CHAIN',
  'RATE_LIMITED',
  'TRACKING_LIMIT_REACHED',
  'TRACKING_UNAVAILABLE',
  'DATABASE_UNAVAILABLE',
  'SWAP_UNAVAILABLE',
  'NO_ROUTE',
  'AMOUNT_TOO_LOW',
  'INSUFFICIENT_BALANCE',
  'QUOTE_EXPIRED',
  'QUOTE_MISMATCH',
  'SIMULATION_FAILED',
  'PROVIDER_ERROR',
  'NOT_A_SWAP',
  'CHAIN_UNAVAILABLE',
  'INTERNAL_ERROR',
]);

/** The one error shape of the API. */
export const apiErrorSchema = z.object({
  code: apiErrorCodeSchema,
  message: z.string(),
  /** Only for INVALID_REQUEST. */
  details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
});

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;
