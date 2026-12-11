import { marketPricesResponseSchema, type MarketPricesQuery } from '@stakeflow/shared';
import { apiGet } from '@/lib/api';

export interface MarketPricesParams {
  /** Registry asset IDs. Empty or missing means every supported asset. */
  assets?: readonly string[];
  chainId?: MarketPricesQuery['chainId'];
}

/** Prices come from the StakeFlow API. The browser never calls the provider or holds a key. */
export function fetchMarketPrices({ assets, chainId }: MarketPricesParams, signal?: AbortSignal) {
  const query = new URLSearchParams({ quote: 'USD' });
  if (chainId !== undefined) query.set('chainId', String(chainId));
  if (assets && assets.length > 0) query.set('assets', assets.join(','));

  return apiGet(`/api/v1/market/prices?${query}`, marketPricesResponseSchema, signal);
}
