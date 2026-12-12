import type { SupportedAsset } from '@stakeflow/shared';

/**
 * Links a registry asset to its identifier at the market data provider. Provider identifiers are
 * kept apart from contract addresses and are never taken from a request.
 *
 * Only add an asset here after its listing is verified on the provider by its provider ID, and,
 * for a token, by its contract address on that chain. A symbol is never enough.
 *
 * Not listed on purpose:
 * - `sfSTK` and `sfRWD` are Sepolia test tokens with no market listing. They are reported as
 *   `unavailable`, never priced as another asset.
 * - Sepolia test `USDC` has no value, so it is not priced as mainnet USDC.
 */
export interface MarketMapping {
  provider: 'coingecko';
  /** CoinGecko coin ID, from `GET /coins/list` (for example `ethereum`). */
  providerAssetId: string;
}

export const MARKET_MAPPINGS: Readonly<Record<string, MarketMapping>> = {
  // Native ETH. The price is the market price of ETH. Sepolia ETH itself has no market value,
  // and the mapping gives the mainnet ETH reference price.
  '11155111:native': { provider: 'coingecko', providerAssetId: 'ethereum' },
};

/** Throws when a mapping points to an asset that is not in the registry. */
export function validateMappings(registry: readonly SupportedAsset[]): void {
  const ids = new Set(registry.map((asset) => asset.id));
  for (const assetId of Object.keys(MARKET_MAPPINGS)) {
    if (!ids.has(assetId)) {
      throw new Error(`Market mapping for ${assetId} has no asset in the registry`);
    }
  }
}

export function getMapping(assetId: string): MarketMapping | undefined {
  return MARKET_MAPPINGS[assetId];
}
