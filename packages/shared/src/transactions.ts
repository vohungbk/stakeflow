import { isAddress } from 'viem';
import { z } from 'zod';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
/** Bounds the database offset. */
export const MAX_PAGE = 10_000;

export const transactionTypeSchema = z.enum([
  'stake',
  'unstake',
  'claim_rewards',
  'fund_rewards',
  'pause',
  'unpause',
]);

/**
 * Finality of the block. Only successful transactions are indexed, because reverted ones emit
 * no events.
 */
export const transactionStatusSchema = z.enum(['confirmed', 'finalized']);

/** Which pool token an amount is in. */
export const tokenRoleSchema = z.enum(['staking', 'reward']);

/** A query value: decimal digits only, so `1e2`, `-1` and an empty value are rejected. */
const integer = (min: number, max: number) =>
  z
    .string()
    .regex(/^\d+$/, 'Must be a whole number')
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));

const blockNumber = integer(0, Number.MAX_SAFE_INTEGER);

export const walletAddressSchema = z
  .string()
  .refine((value) => isAddress(value), 'Invalid address or checksum')
  .transform((value) => value.toLowerCase());

export const transactionHashSchema = z
  .string()
  .regex(/^0x[0-9a-fA-F]{64}$/, 'Invalid transaction hash')
  .transform((value) => value.toLowerCase());

export const transactionListQuerySchema = z
  .strictObject({
    wallet: walletAddressSchema,
    page: integer(1, MAX_PAGE).default(1),
    limit: integer(1, MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
    type: transactionTypeSchema.optional(),
    status: transactionStatusSchema.optional(),
    fromBlock: blockNumber.optional(),
    toBlock: blockNumber.optional(),
  })
  .refine(
    ({ fromBlock, toBlock }) =>
      fromBlock === undefined || toBlock === undefined || fromBlock <= toBlock,
    { path: ['toBlock'], message: 'Must not be lower than fromBlock' },
  );

export const transactionEventSchema = z.object({
  type: transactionTypeSchema,
  /** Name of the contract event. */
  eventName: z.string(),
  logIndex: z.number(),
  walletAddress: z.string().nullable(),
  /** Raw token units as a decimal string. */
  amount: z.string().nullable(),
  token: tokenRoleSchema.nullable(),
});

export const transactionSchema = z.object({
  hash: z.string(),
  type: transactionTypeSchema,
  walletAddress: z.string().nullable(),
  /** Decimal string. */
  blockNumber: z.string(),
  /** ISO 8601, UTC. */
  blockTimestamp: z.string(),
  transactionIndex: z.number(),
  status: transactionStatusSchema,
  contractAddress: z.string(),
  /** In log order. */
  events: z.array(transactionEventSchema),
});

export const paginationSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  totalPages: z.number(),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export const transactionListResponseSchema = z.object({
  data: z.array(transactionSchema),
  pagination: paginationSchema,
});

export const transactionDetailResponseSchema = z.object({ data: transactionSchema });

export type TransactionType = z.infer<typeof transactionTypeSchema>;
export type TransactionStatus = z.infer<typeof transactionStatusSchema>;
export type TokenRole = z.infer<typeof tokenRoleSchema>;
export type TransactionListQuery = z.infer<typeof transactionListQuerySchema>;
export type TransactionEvent = z.infer<typeof transactionEventSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type Pagination = z.infer<typeof paginationSchema>;
export type TransactionListResponse = z.infer<typeof transactionListResponseSchema>;
export type TransactionDetailResponse = z.infer<typeof transactionDetailResponseSchema>;
