'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMarketPrices } from '@/features/market';
import { usePortfolioAssets } from './use-portfolio-assets';
import { valuePortfolio } from './valuation';
import type { PortfolioValuation } from './valuation-types';

/** The valuation re-checks price age this often. It is a local timer and makes no request. */
const AGE_CHECK_MS = 60_000;

export type PortfolioValuationState =
  | 'disconnected'
  | 'connecting'
  | 'unsupported-network'
  /** Balances or prices are awaited for the first time. No valuation yet. */
  | 'loading'
  /** Every balance failed to read. */
  | 'error'
  /** Every balance was read and is zero. The valuation is available and its total is zero. */
  | 'empty'
  | 'ready';

/**
 * Valuation of the connected wallet: balances (M5.1) x registry (M5.2) x prices (M5.3).
 *
 * - Balances and prices are read by the existing hooks, so there is no new RPC or price request.
 *   Prices are requested once per chain and asset list and are shared by every consumer.
 * - The valuation is derived on each render from those cached results. It is not stored, so it
 *   cannot outlive its inputs or leak into another wallet. The account and chain are in the
 *   balance query keys, and the chain is in the price key.
 * - Without a usable wallet, `valuation` is undefined and nothing is read.
 * - A failed price refresh keeps the last prices, and they are marked stale once they are old.
 *   A failed first price read leaves the assets unpriced. It never fails the valuation.
 * - No polling. The data refreshes with `refetch`, after a wallet or chain change, or when the
 *   cached reads expire and the page is used again.
 */
export function usePortfolioValuation() {
  const portfolio = usePortfolioAssets();
  const { state, chainId, items } = portfolio;
  const ready = state === 'ready';

  const assetIds = useMemo(() => items.map((item) => item.definition.id), [items]);
  const market = useMarketPrices(
    { chainId, assets: assetIds },
    { enabled: ready && assetIds.length > 0 },
  );

  const now = useNow(ready);
  const { walletAddress } = portfolio;
  const { refetch: refetchBalances } = portfolio;
  const { refetch: refetchPrices } = market;

  const balancesLoading = portfolio.isLoading;
  const pricesLoading = market.isLoading;
  const settled = ready && !balancesLoading && !pricesLoading;
  const allFailed = items.length > 0 && items.every((item) => item.status === 'error');

  const valuation = useMemo<PortfolioValuation | undefined>(() => {
    if (!settled || chainId === undefined || !walletAddress) return undefined;
    return valuePortfolio({
      walletAddress,
      chainId,
      items,
      prices: market.prices,
      // Without any answer, a missing price is unknown. With one, it is the answer.
      priceRequestFailed: market.isError && market.prices.size === 0,
      now,
    });
  }, [settled, chainId, walletAddress, items, market.prices, market.isError, now]);

  const refetch = useCallback(async () => {
    await Promise.all([refetchBalances(), refetchPrices()]);
  }, [refetchBalances, refetchPrices]);

  let status: PortfolioValuationState;
  if (state !== 'ready') status = state;
  else if (!settled) status = 'loading';
  else if (allFailed) status = 'error';
  else if (portfolio.isEmpty) status = 'empty';
  else status = 'ready';

  return {
    status,
    valuation,
    chainId,
    /** The last price refresh failed. Earlier prices are used and marked stale when old. */
    priceRefreshFailed: market.isError && market.prices.size > 0,
    /** The price request failed and there is no earlier answer. Assets are then unpriced. */
    pricesUnavailable: market.isError && market.prices.size === 0,
    /** Required by the provider terms. Show it where prices are shown. */
    attribution: market.attribution,
    isFetching: portfolio.isFetching || market.isFetching,
    refetch,
  };
}

/** Epoch milliseconds, updated on an interval while a wallet is in use. */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, AGE_CHECK_MS);
    return () => clearInterval(id);
  }, [active]);

  return now;
}
