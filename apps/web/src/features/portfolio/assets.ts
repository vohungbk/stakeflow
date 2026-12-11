import { createSupportedAssetRegistry, type SupportedAsset } from '@stakeflow/shared';
import { deployment } from '@/lib/contracts';
import type { wagmiConfig } from '@/lib/wagmi';

/**
 * Supported Assets Registry. The only source of what the portfolio treats as supported.
 * The entries live in `@stakeflow/shared`, so the API uses the same registry. Token addresses come
 * from the deployment record. Validated at load: an invalid or duplicate entry throws.
 */
export const SUPPORTED_ASSET_REGISTRY: readonly SupportedAsset[] =
  createSupportedAssetRegistry(deployment);

/** Chain IDs known to the Wagmi config. It widens when a chain is added there. */
export type ConfiguredChainId = (typeof wagmiConfig)['chains'][number]['id'];

/** Enabled assets of a chain, in display order. Empty for an unsupported chain. */
export function supportedAssets(chainId: number): readonly SupportedAsset[] {
  return SUPPORTED_ASSET_REGISTRY.filter((asset) => asset.chainId === chainId && asset.enabled);
}

export function isSupportedChain(chainId: number | undefined): chainId is ConfiguredChainId {
  return chainId !== undefined && supportedAssets(chainId).length > 0;
}

export function getSupportedAsset(id: string): SupportedAsset | undefined {
  return SUPPORTED_ASSET_REGISTRY.find((asset) => asset.id === id && asset.enabled);
}

/** Looks up a token by address. An address that is not registered is not supported. */
export function findSupportedToken(chainId: number, address: string): SupportedAsset | undefined {
  const lower = address.toLowerCase();
  return supportedAssets(chainId).find((asset) => asset.contractAddress?.toLowerCase() === lower);
}

/** Text for an icon when there is no verified logo. */
export function assetFallbackLabel(asset: { symbol: string }): string {
  return (
    asset.symbol
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 3)
      .toUpperCase() || '?'
  );
}
