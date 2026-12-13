import deployment from '@stakeflow/contracts/deployments/11155111.json' with { type: 'json' };
import { isAddress } from 'viem';
import { z } from 'zod';

/** The only supported network. */
export const SEPOLIA_CHAIN_ID = 11155111;

/** A line such as `NAME=` means unset. */
const blankAsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

const integer = (min: number, max: number, fallback: number) =>
  blankAsUnset(z.coerce.number().int().min(min).max(max).default(fallback));

const envSchema = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    // Only used to require CORS_ORIGIN in production.
    NODE_ENV: z.string().optional(),
    // The one web origin that may call the API. A trailing slash or path is dropped.
    CORS_ORIGIN: blankAsUnset(
      z
        .url({ protocol: /^https?$/ })
        .transform((value) => new URL(value).origin)
        .optional(),
    ),
    // Reverse proxies in front of the API. Rate limits use the client address behind them.
    TRUST_PROXY_HOPS: integer(0, 10, 0),
    // Secret. It has no default, so a missing value stops the startup.
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),

    INDEXER_ENABLED: blankAsUnset(z.stringbool().default(false)),
    // Secret, because a provider URL usually holds an API key.
    SEPOLIA_RPC_URL: blankAsUnset(z.url({ protocol: /^https?$/ }).optional()),
    INDEXER_CHAIN_ID: integer(SEPOLIA_CHAIN_ID, SEPOLIA_CHAIN_ID, SEPOLIA_CHAIN_ID),
    // Public values. The defaults come from the deployment record.
    INDEXER_STAKING_ADDRESS: blankAsUnset(
      z
        .string()
        .refine((value) => isAddress(value), 'Invalid address or checksum')
        .default(deployment.contracts.staking.address as `0x${string}`),
    ),
    INDEXER_START_BLOCK: integer(
      0,
      Number.MAX_SAFE_INTEGER,
      deployment.contracts.staking.deploymentBlock,
    ),
    INDEXER_BLOCK_RANGE: integer(1, 10_000, 500),
    // Log queries in parallel. Each one covers at most INDEXER_BLOCK_RANGE blocks.
    INDEXER_CONCURRENCY: integer(1, 10, 3),
    // `eth_getLogs` calls started per second. The default fits the Alchemy free plan.
    INDEXER_LOG_QUERIES_PER_SECOND: integer(1, 100, 5),
    INDEXER_POLL_INTERVAL_MS: integer(1000, 600_000, 12_000),
    INDEXER_CONFIRMATIONS: integer(0, 1000, 12),

    // Swap quotes (Uniswap API). Without a key the swap endpoints answer SWAP_UNAVAILABLE.
    // Secret. It is only sent to the provider and never returned or logged.
    UNISWAP_API_KEY: blankAsUnset(z.string().trim().min(1).optional()),
    UNISWAP_REQUEST_TIMEOUT_MS: integer(1000, 60_000, 8000),

    // Market data (CoinGecko). It works without a key at a low rate limit.
    // Secret. It is only sent to the provider and never returned or logged.
    COINGECKO_API_KEY: blankAsUnset(z.string().trim().min(1).optional()),
    // A host of a paid plan is `https://pro-api.coingecko.com/api/v3`.
    MARKET_API_BASE_URL: blankAsUnset(
      z
        .url({ protocol: /^https$/ })
        .transform((value) => value.replace(/\/+$/, ''))
        .default('https://api.coingecko.com/api/v3'),
    ),
    MARKET_REQUEST_TIMEOUT_MS: integer(1000, 60_000, 8000),
    // A price younger than this is served from memory.
    MARKET_CACHE_TTL_SECONDS: integer(5, 3600, 60),
    // A price whose provider update is older than this is marked stale.
    MARKET_STALE_AFTER_SECONDS: integer(30, 86_400, 900),

    // Portfolio history (M5.6). Run exactly one instance with it enabled.
    HISTORY_ENABLED: blankAsUnset(z.stringbool().default(false)),
    // One snapshot per tracked wallet and interval.
    HISTORY_INTERVAL_SECONDS: integer(60, 86_400, 3600),
    // Registration is public, so the number of tracked wallets is capped.
    HISTORY_MAX_WALLETS: integer(1, 10_000, 100),
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.CORS_ORIGIN, {
    path: ['CORS_ORIGIN'],
    message: 'Required when NODE_ENV is production',
  })
  .refine((env) => !env.HISTORY_ENABLED || env.SEPOLIA_RPC_URL, {
    path: ['SEPOLIA_RPC_URL'],
    message: 'Required when HISTORY_ENABLED is true',
  })
  .refine((env) => !env.INDEXER_ENABLED || env.SEPOLIA_RPC_URL, {
    path: ['SEPOLIA_RPC_URL'],
    message: 'Required when INDEXER_ENABLED is true',
  })
  .refine((env) => env.MARKET_STALE_AFTER_SECONDS >= env.MARKET_CACHE_TTL_SECONDS, {
    path: ['MARKET_STALE_AFTER_SECONDS'],
    message: 'Must not be lower than MARKET_CACHE_TTL_SECONDS',
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}
