import { isAddress } from 'viem';
import { sepolia } from 'viem/chains';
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
  'swap',
]);

/**
 * `confirmed` and `finalized` are successful transactions, by the finality of their block.
 * Only swaps can be `pending` or `failed`: a reverted staking call emits no event to index.
 */
export const transactionStatusSchema = z.enum(['confirmed', 'finalized', 'pending', 'failed']);

/** `success` filters for confirmed and finalized together. */
export const transactionStatusFilterSchema = z.enum([
  ...transactionStatusSchema.options,
  'success',
]);

export const transactionCategorySchema = z.enum(['all', 'staking', 'trading']);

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
    status: transactionStatusFilterSchema.optional(),
    /** Staking only unless asked for, so consumers from before swaps are not changed. */
    category: transactionCategorySchema.default('staking'),
    chainId: integer(sepolia.id, sepolia.id).optional(),
    /** A registry asset ID. */
    token: z
      .string()
      .regex(/^\d+:(native|0x[0-9a-fA-F]{40})$/, 'Invalid asset identifier')
      .transform((value) => value.toLowerCase())
      .optional(),
    /** A token symbol, or a transaction hash from its start. */
    search: z
      .string()
      .trim()
      .min(1)
      .max(66)
      .regex(/^[0-9a-zA-Z]+$/, 'Letters and digits only')
      .optional(),
    /** ISO 8601. Only transactions at or after this time. */
    since: z.iso.datetime().optional(),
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

const swapAssetSchema = z.object({
  assetId: z.string(),
  symbol: z.string(),
  decimals: z.number(),
});

export const swapDetailsSchema = z.object({
  tokenIn: swapAssetSchema,
  /** Null while it is not known. */
  tokenOut: swapAssetSchema.nullable(),
  /** Base units as decimal strings. The output is null until the swap succeeded. */
  amountIn: z.string().nullable(),
  amountOut: z.string().nullable(),
  /** Network fee in wei. */
  fee: z.string().nullable(),
  from: z.string(),
  to: z.string(),
});

export const transactionSchema = z.object({
  hash: z.string(),
  type: transactionTypeSchema,
  walletAddress: z.string().nullable(),
  /** Decimal string. Null while pending. */
  blockNumber: z.string().nullable(),
  /** ISO 8601, UTC. The submission time while pending. */
  blockTimestamp: z.string(),
  transactionIndex: z.number(),
  status: transactionStatusSchema,
  contractAddress: z.string(),
  /** In log order. Empty for a swap. */
  events: z.array(transactionEventSchema),
  swap: swapDetailsSchema.optional(),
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
  /** Counts of all activity of the wallet, whatever the filters are. */
  summary: z.object({ total: z.number(), successful: z.number(), pending: z.number() }).optional(),
});

export const transactionDetailResponseSchema = z.object({ data: transactionSchema });

/** A swap the app submitted. Only the hash is trusted after it is checked on-chain. */
export const swapRegistrationSchema = z.strictObject({
  chainId: z.literal(sepolia.id),
  hash: transactionHashSchema,
  wallet: walletAddressSchema,
  /** The reviewed output asset. Used only while the logs cannot tell. */
  tokenOut: z
    .string()
    .regex(/^\d+:(native|0x[0-9a-fA-F]{40})$/)
    .transform((value) => value.toLowerCase()),
});

export type TransactionCategory = z.infer<typeof transactionCategorySchema>;
export type TransactionStatusFilter = z.infer<typeof transactionStatusFilterSchema>;
export type SwapDetails = z.infer<typeof swapDetailsSchema>;
export type SwapRegistration = z.output<typeof swapRegistrationSchema>;
export type TransactionType = z.infer<typeof transactionTypeSchema>;
export type TransactionStatus = z.infer<typeof transactionStatusSchema>;
export type TokenRole = z.infer<typeof tokenRoleSchema>;
export type TransactionListQuery = z.infer<typeof transactionListQuerySchema>;
export type TransactionEvent = z.infer<typeof transactionEventSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type Pagination = z.infer<typeof paginationSchema>;
export type TransactionListResponse = z.infer<typeof transactionListResponseSchema>;
export type TransactionDetailResponse = z.infer<typeof transactionDetailResponseSchema>;
