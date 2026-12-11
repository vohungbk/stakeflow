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
    CORS_ORIGIN: z.url().default('http://localhost:3000'),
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
    INDEXER_POLL_INTERVAL_MS: integer(1000, 600_000, 12_000),
    INDEXER_CONFIRMATIONS: integer(0, 1000, 12),
  })
  .refine((env) => !env.INDEXER_ENABLED || env.SEPOLIA_RPC_URL, {
    path: ['SEPOLIA_RPC_URL'],
    message: 'Required when INDEXER_ENABLED is true',
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}
