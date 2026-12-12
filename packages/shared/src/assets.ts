import { getAddress, isAddress } from 'viem';
import { sepolia } from 'viem/chains';
import { z } from 'zod';

export const ASSET_TYPES = ['native', 'erc20'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

/** ERC-20 `decimals()` returns a uint8. */
export const MAX_DECIMALS = 255;

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .refine(
      (value) => ![...value].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127),
      'Control characters are not allowed',
    )
    .max(max);

/** One registry entry as written in code. Address and id are normalized by `buildRegistry`. */
export const assetInputSchema = z
  .strictObject({
    chainId: z.number().int().positive(),
    type: z.enum(ASSET_TYPES),
    /** Required for `erc20`, forbidden for `native`. */
    contractAddress: z.string().nullable(),
    symbol: text(32),
    name: text(64),
    displayName: text(64),
    decimals: z.number().int().min(0).max(MAX_DECIMALS),
    enabled: z.boolean(),
    order: z.number().int().min(0),
    /** Only with a verified source, such as the explorer of the chain. */
    explorerUrl: z.url({ protocol: /^https$/ }).optional(),
  })
  .superRefine((asset, ctx) => {
    if (asset.type === 'native' && asset.contractAddress !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['contractAddress'],
        message: 'A native asset has no contract address',
      });
    }
    if (
      asset.type === 'erc20' &&
      (asset.contractAddress === null || !isAddress(asset.contractAddress))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['contractAddress'],
        message: 'An ERC-20 asset needs a valid contract address',
      });
    }
  });

export type AssetInput = z.input<typeof assetInputSchema>;

/** A validated, normalized registry entry. */
export interface SupportedAsset {
  /** `<chainId>:native` or `<chainId>:<lowercase address>`. Unique in the registry. */
  id: string;
  chainId: number;
  type: AssetType;
  isNative: boolean;
  /** Checksummed. Null for the native asset. */
  contractAddress: `0x${string}` | null;
  symbol: string;
  name: string;
  displayName: string;
  decimals: number;
  enabled: boolean;
  order: number;
  explorerUrl?: string;
}

export function assetId(chainId: number, contractAddress: string | null): string {
  return `${chainId}:${contractAddress === null ? 'native' : contractAddress.toLowerCase()}`;
}

/**
 * Validates and normalizes the entries. Throws on an invalid entry, a duplicate id or a duplicate
 * token address in a chain. The result is sorted by chain and display order.
 */
export function buildRegistry(inputs: readonly unknown[]): readonly SupportedAsset[] {
  const seen = new Set<string>();
  const assets: SupportedAsset[] = [];

  inputs.forEach((input, index) => {
    const parsed = assetInputSchema.safeParse(input);
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'entry'}: ${issue.message}`)
        .join('; ');
      throw new Error(`Invalid asset registry entry #${index}: ${detail}`);
    }

    const { contractAddress, type, ...rest } = parsed.data;
    const address = contractAddress === null ? null : getAddress(contractAddress);
    const id = assetId(rest.chainId, address);

    if (seen.has(id)) {
      throw new Error(
        address === null
          ? `Duplicate native asset on chain ${rest.chainId}`
          : `Duplicate token address ${address} on chain ${rest.chainId}`,
      );
    }
    seen.add(id);

    assets.push({
      ...rest,
      id,
      type,
      isNative: type === 'native',
      contractAddress: address,
    });
  });

  return assets.sort((a, b) => a.chainId - b.chainId || a.order - b.order);
}

/** Explorer of Ethereum Sepolia. The only verified explorer source in the project. */
const SEPOLIA_EXPLORER_URL = 'https://sepolia.etherscan.io';

/**
 * Circle's test USDC on Ethereum Sepolia. It has no value and is not the mainnet token.
 * Address: https://developers.circle.com/stablecoins/usdc-contract-addresses
 */
const SEPOLIA_USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';

/** Token addresses of the deployment record (`packages/contracts/deployments/11155111.json`). */
export interface TokenDeployment {
  stakingToken: string;
  rewardToken: string;
}

/**
 * The Supported Assets Registry, shared by the web app and the API.
 *
 * - The native asset takes its metadata from the Viem chain definition.
 * - StakeFlow token addresses come only from the deployment record that the caller passes. A third
 *   party token needs an address from its issuer, named in a comment. Never guess one.
 * - Token name, symbol and decimals are configured here. They were checked on Sepolia against the
 *   contracts. The web app compares them with the contracts again at runtime.
 * - A logo is not set, because there is no verified source.
 *
 * To support another chain: add it to the Wagmi config, then add its entries here.
 */
export function createSupportedAssetRegistry(
  deployment: TokenDeployment | undefined,
): readonly SupportedAsset[] {
  const { nativeCurrency } = sepolia;
  const usdc: AssetInput = {
    chainId: sepolia.id,
    type: 'erc20',
    contractAddress: SEPOLIA_USDC_ADDRESS,
    symbol: 'USDC',
    name: 'USDC',
    displayName: 'Test USDC (Sepolia)',
    decimals: 6,
    enabled: true,
    order: 3,
    explorerUrl: `${SEPOLIA_EXPLORER_URL}/token/${SEPOLIA_USDC_ADDRESS}`,
  };
  const entries: AssetInput[] = [
    {
      chainId: sepolia.id,
      type: 'native',
      contractAddress: null,
      symbol: nativeCurrency.symbol,
      name: nativeCurrency.name,
      displayName: nativeCurrency.name,
      decimals: nativeCurrency.decimals,
      enabled: true,
      order: 0,
    },
    usdc,
  ];

  if (deployment) {
    entries.push(
      {
        chainId: sepolia.id,
        type: 'erc20',
        contractAddress: deployment.stakingToken,
        symbol: 'sfSTK',
        name: 'StakeFlow Test Stake',
        displayName: 'StakeFlow Stake',
        decimals: 18,
        enabled: true,
        order: 1,
        explorerUrl: `${SEPOLIA_EXPLORER_URL}/token/${deployment.stakingToken}`,
      },
      {
        chainId: sepolia.id,
        type: 'erc20',
        contractAddress: deployment.rewardToken,
        symbol: 'sfRWD',
        name: 'StakeFlow Test Reward',
        displayName: 'StakeFlow Reward',
        decimals: 18,
        enabled: true,
        order: 2,
        explorerUrl: `${SEPOLIA_EXPLORER_URL}/token/${deployment.rewardToken}`,
      },
    );
  }

  return buildRegistry(entries);
}
