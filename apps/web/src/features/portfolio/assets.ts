import { getAddress } from 'viem';
import { sepolia } from 'viem/chains';
import { deployment } from '@/lib/contracts';
import type { wagmiConfig } from '@/lib/wagmi';
import type { PortfolioAssetDefinition } from './types';

export function nativeAssetId(chainId: number): string {
  return `${chainId}:native`;
}

export function tokenAssetId(chainId: number, address: string): string {
  return `${chainId}:${address.toLowerCase()}`;
}

function native(chainId: number): PortfolioAssetDefinition {
  return { id: nativeAssetId(chainId), chainId, contractAddress: null, isNative: true };
}

function token(chainId: number, address: `0x${string}`): PortfolioAssetDefinition {
  const contractAddress = getAddress(address);
  return {
    id: tokenAssetId(chainId, contractAddress),
    chainId,
    contractAddress,
    isNative: false,
  };
}

/**
 * Supported assets by chain. Add a chain here to support it. Token addresses come only from the
 * deployment record. Symbols, names and decimals are read from the contracts.
 */
const SUPPORTED_ASSETS: Record<number, readonly PortfolioAssetDefinition[]> = {
  [sepolia.id]: [
    native(sepolia.id),
    ...(deployment
      ? [token(sepolia.id, deployment.stakingToken), token(sepolia.id, deployment.rewardToken)]
      : []),
  ],
};

/** Chain IDs known to the Wagmi config. It widens when a chain is added there. */
export type ConfiguredChainId = (typeof wagmiConfig)['chains'][number]['id'];

export function isSupportedChain(chainId: number | undefined): chainId is ConfiguredChainId {
  return chainId !== undefined && chainId in SUPPORTED_ASSETS;
}

export function supportedAssets(chainId: number): readonly PortfolioAssetDefinition[] {
  return SUPPORTED_ASSETS[chainId] ?? [];
}

/** Native currency name by chain, from the Viem chain definition. */
const NATIVE_NAMES: Record<number, string> = {
  [sepolia.id]: sepolia.nativeCurrency.name,
};

export function nativeAssetName(chainId: number, fallback: string): string {
  return NATIVE_NAMES[chainId] ?? fallback;
}
