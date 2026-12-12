import { z } from 'zod';
import { walletAddressSchema } from './transactions.js';

export const HISTORY_RANGES = ['1D', '1W', '1M', '1Y', 'ALL'] as const;
export const historyRangeSchema = z.enum(HISTORY_RANGES);

/** A query value: decimal digits only. */
const chainIdParam = z
  .string()
  .regex(/^\d+$/, 'Must be a whole number')
  .transform(Number)
  .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

export const portfolioHistoryQuerySchema = z.strictObject({
  wallet: walletAddressSchema,
  chainId: chainIdParam,
  range: historyRangeSchema,
});

/** Body of `POST /api/v1/portfolio/wallets`. */
export const trackWalletBodySchema = z.strictObject({
  wallet: walletAddressSchema,
  chainId: z.number().int().positive(),
});

export const trackWalletResponseSchema = z.object({
  data: z.object({
    wallet: z.string(),
    chainId: z.number(),
    /** ISO 8601, UTC. */
    trackedSince: z.string(),
  }),
});

const decimalString = z.string().regex(/^\d+(\.\d+)?$/);

/** One persisted snapshot. Nothing here is averaged, interpolated or repriced. */
export const portfolioHistoryPointSchema = z.object({
  /** When the snapshot was taken. ISO 8601, UTC. */
  timestamp: z.string(),
  /** USD. Null when no asset with a balance had a price. It is never zero for that reason. */
  totalValueUsd: decimalString.nullable(),
  /** The part of the total that came from stale prices. */
  staleValueUsd: decimalString,
  completeness: z.enum(['complete', 'partial', 'none']),
  freshness: z.enum(['fresh', 'partially-stale', 'stale']).nullable(),
  assetCount: z.number(),
  pricedCount: z.number(),
  unpricedCount: z.number(),
  /** Oldest provider price time behind the total. Null when nothing was priced. */
  oldestPriceUpdatedAt: z.string().nullable(),
  /** Block of the balance reads. Decimal string. */
  blockNumber: z.string(),
});

export const portfolioHistoryResponseSchema = z.object({
  /** Oldest first. Missing intervals are absent. */
  data: z.array(portfolioHistoryPointSchema),
  meta: z.object({
    wallet: z.string(),
    chainId: z.number(),
    range: historyRangeSchema,
    /** Start of the queried window. Null for `ALL` without any snapshot. */
    from: z.string().nullable(),
    to: z.string(),
    /** One point at most per this many seconds. A larger step between points is a gap. */
    resolutionSeconds: z.number(),
    /** The configured collection interval. */
    intervalSeconds: z.number(),
    collectionEnabled: z.boolean(),
    /** Null when the wallet is not tracked. */
    trackedSince: z.string().nullable(),
    /** All snapshots of the wallet, not only those in the window. */
    snapshotCount: z.number(),
    firstSnapshotAt: z.string().nullable(),
    lastSnapshotAt: z.string().nullable(),
  }),
});

export type HistoryRange = z.infer<typeof historyRangeSchema>;
export type PortfolioHistoryQuery = z.infer<typeof portfolioHistoryQuerySchema>;
export type TrackWalletBody = z.infer<typeof trackWalletBodySchema>;
export type TrackWalletResponse = z.infer<typeof trackWalletResponseSchema>;
export type PortfolioHistoryPoint = z.infer<typeof portfolioHistoryPointSchema>;
export type PortfolioHistoryResponse = z.infer<typeof portfolioHistoryResponseSchema>;
