'use client';

import { useQuery } from '@tanstack/react-query';
import type { MarketPrice } from '@stakeflow/shared';
import { ApiRequestError } from '@/lib/api';
import { fetchMarketPrices, type MarketPricesParams } from './api';

/** The API caches for a minute. A shorter client cache would not give newer prices. */
const STALE_TIME = 60_000;

function retry(failureCount: number, error: Error): boolean {
  if (failureCount >= 1 || !(error instanceof ApiRequestError)) return false;
  return error.failure === 'network' || (error.status ?? 0) >= 500;
}

/**
 * Prices of registered assets, in one request. There is no polling and no placeholder data.
 * Read `status` of each price: `unavailable` is a missing listing, never a zero price.
 */
export function useMarketPrices(
  params: MarketPricesParams = {},
  options: { enabled?: boolean } = {},
) {
  const assets = params.assets ? [...params.assets].sort() : undefined;

  const query = useQuery({
    queryKey: ['market-prices', 'USD', params.chainId, assets],
    queryFn: ({ signal }) => fetchMarketPrices({ ...params, assets }, signal),
    enabled: options.enabled ?? true,
    staleTime: STALE_TIME,
    retry,
  });

  const prices = new Map<string, MarketPrice>(
    query.data?.data.map((price) => [price.assetId, price]),
  );

  return {
    /** By asset ID. Empty while loading or after an error. */
    prices,
    attribution: query.data?.meta.attribution,
    /** True only while the first answer is awaited. A disabled query is not loading. */
    isLoading: query.isPending && query.fetchStatus !== 'idle',
    /** The request failed. Individual assets with no price are not an error. */
    isError: query.isError,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
