import { z } from 'zod';

/** Quote currencies the API supports. */
export const QUOTE_CURRENCIES = ['USD'] as const;
export const quoteCurrencySchema = z.enum(QUOTE_CURRENCIES);

/** At most this many assets in one request. */
export const MAX_MARKET_ASSETS = 50;

const assetIdSchema = z
  .string()
  .regex(/^\d+:(native|0x[0-9a-fA-F]{40})$/, 'Invalid asset identifier')
  .transform((value) => value.toLowerCase());

/**
 * `assets` is a comma separated list of registry asset identifiers. Identifiers that are not in
 * the registry are rejected by the service. A client cannot name a provider ID or an address that
 * is not registered.
 */
export const marketPricesQuerySchema = z.strictObject({
  quote: z
    .string()
    .transform((value) => value.toUpperCase())
    .pipe(quoteCurrencySchema)
    .default('USD'),
  chainId: z
    .string()
    .regex(/^\d+$/, 'Must be a whole number')
    .transform(Number)
    .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER))
    .optional(),
  assets: z
    .string()
    .transform((value) => value.split(',').map((item) => item.trim()))
    .pipe(z.array(assetIdSchema).min(1).max(MAX_MARKET_ASSETS))
    .transform((list) => [...new Set(list)])
    .optional(),
});

/**
 * - `available`: a price from the provider, within the freshness threshold.
 * - `stale`: a price that is older than the freshness threshold. It is the last known value.
 * - `unavailable`: the asset has no verified market listing. This is not a price of zero.
 * - `error`: the asset has a listing, but no usable price could be read.
 */
export const marketPriceStatusSchema = z.enum(['available', 'stale', 'unavailable', 'error']);

export const marketPriceReasonSchema = z.enum([
  'no-market-listing',
  'provider-error',
  'rate-limited',
  'timeout',
  'invalid-response',
]);

export const marketPriceSchema = z.object({
  assetId: z.string(),
  chainId: z.number(),
  /** Checksummed. Null for the native asset. */
  contractAddress: z.string().nullable(),
  isNative: z.boolean(),
  symbol: z.string(),
  quote: quoteCurrencySchema,
  /** Decimal string, greater than zero. Null unless the status is `available` or `stale`. */
  price: z
    .string()
    .regex(/^\d+(\.\d+)?$/)
    .nullable(),
  status: marketPriceStatusSchema,
  /** `fresh` or `stale` when there is a price. Null when there is none. */
  freshness: z.enum(['fresh', 'stale']).nullable(),
  /** Only for `unavailable` and `error`, and for a `stale` price that could not be refreshed. */
  reason: marketPriceReasonSchema.nullable(),
  provider: z.literal('coingecko').nullable(),
  /** Identifier of the asset at the provider. Never a symbol. */
  providerAssetId: z.string().nullable(),
  /** When the provider last updated the price. ISO 8601, UTC. */
  updatedAt: z.string().nullable(),
  /** When StakeFlow read the price from the provider. ISO 8601, UTC. */
  retrievedAt: z.string().nullable(),
});

export const marketPricesResponseSchema = z.object({
  data: z.array(marketPriceSchema),
  meta: z.object({
    quote: quoteCurrencySchema,
    /** Required by the provider terms. Show it where the prices are shown. */
    attribution: z.object({ text: z.string(), url: z.string() }),
    /** ISO 8601, UTC. */
    generatedAt: z.string(),
  }),
});

export type QuoteCurrency = z.infer<typeof quoteCurrencySchema>;
export type MarketPricesQuery = z.infer<typeof marketPricesQuerySchema>;
export type MarketPriceStatus = z.infer<typeof marketPriceStatusSchema>;
export type MarketPriceReason = z.infer<typeof marketPriceReasonSchema>;
export type MarketPrice = z.infer<typeof marketPriceSchema>;
export type MarketPricesResponse = z.infer<typeof marketPricesResponseSchema>;
