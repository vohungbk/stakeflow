// Pure module. Combines balances (M5.1), registry assets (M5.2) and prices (M5.3).

import type { MarketPrice } from '@stakeflow/shared';
import {
  formatDecimal,
  multiplyAmountByPrice,
  parseDecimal,
  sumDecimals,
  type Decimal,
} from './decimal';
import type { PortfolioAssetResult } from './types';
import type {
  ChainValuation,
  PortfolioValuation,
  PortfolioValuationAsset,
  PriceFreshness,
  ValuationCompleteness,
  ValuationCounts,
  ValuationFreshness,
  ValuationReason,
} from './valuation-types';

/**
 * A price older than this is stale, even when the API still called it fresh (for example a page
 * that stayed open). It matches the API default `MARKET_STALE_AFTER_SECONDS`. The API status
 * `stale` is always honored, so a stricter API setting still wins.
 */
export const PRICE_STALE_AFTER_MS = 900_000;

export interface ValuationInput {
  walletAddress: `0x${string}`;
  chainId: number;
  /** One result per supported asset. Results that are still loading must not be passed. */
  items: readonly PortfolioAssetResult[];
  /** Prices by registry asset ID. */
  prices: ReadonlyMap<string, MarketPrice>;
  /** The price request failed, so a missing price is unknown and not a missing listing. */
  priceRequestFailed: boolean;
  /** Epoch milliseconds. Passed in, so the function stays pure. */
  now: number;
  staleAfterMs?: number;
}

export function valuePortfolio({
  walletAddress,
  chainId,
  items,
  prices,
  priceRequestFailed,
  now,
  staleAfterMs = PRICE_STALE_AFTER_MS,
}: ValuationInput): PortfolioValuation {
  // One entry per asset ID, so an asset is never counted twice.
  const byId = new Map<string, { asset: PortfolioValuationAsset; value: Decimal | null }>();

  for (const item of items) {
    const id = item.definition.id;
    if (byId.has(id)) continue;
    byId.set(
      id,
      valueItem(item, walletAddress, prices.get(id), priceRequestFailed, now, staleAfterMs),
    );
  }

  const entries = [...byId.values()];
  const assets = entries.map((entry) => entry.asset);
  const chainIds = [...new Set(assets.map((asset) => asset.chainId))];
  const chains = chainIds.map((id) =>
    summarizeChain(
      id,
      entries.filter((entry) => entry.asset.chainId === id),
    ),
  );
  const total = summarizeChain(chainId, entries);

  return {
    walletAddress,
    chainId,
    quote: 'USD',
    assets,
    totalValuedUsd: total.totalValuedUsd,
    staleValueUsd: total.staleValueUsd,
    provisionalTotalUsd: total.provisionalTotalUsd,
    completeness: completenessOf(assets),
    freshness: freshnessOf(total.counts),
    counts: total.counts,
    chains,
    generatedAt: new Date(now).toISOString(),
  };
}

function valueItem(
  item: PortfolioAssetResult,
  walletAddress: `0x${string}`,
  price: MarketPrice | undefined,
  priceRequestFailed: boolean,
  now: number,
  staleAfterMs: number,
): { asset: PortfolioValuationAsset; value: Decimal | null } {
  const { definition } = item;
  const base = {
    assetId: definition.id,
    chainId: definition.chainId,
    walletAddress,
    contractAddress: definition.contractAddress,
    isNative: definition.isNative,
    symbol: definition.symbol,
    name: definition.name,
    decimals: definition.decimals,
    quote: 'USD' as const,
  };
  const noPrice = {
    priceUsd: null,
    valueUsd: null,
    priceSource: null,
    priceUpdatedAt: null,
    priceRetrievedAt: null,
    priceFreshness: null,
  };

  // A balance that could not be read is not a zero balance. It is not valued and not hidden.
  if (item.status !== 'ready') {
    return {
      value: null,
      asset: {
        ...base,
        ...noPrice,
        rawBalance: null,
        formattedBalance: null,
        status: 'error',
        reason: item.status === 'error' ? item.reason : 'read-failed',
      },
    };
  }

  const { rawBalance, formattedBalance } = item.asset;
  const balance = { rawBalance, formattedBalance };
  const parsedPrice = price?.price != null ? parseDecimal(price.price) : undefined;

  // No usable price. Never a zero price, and never a price of another asset.
  if (!price || !parsedPrice || parsedPrice.coefficient === 0n) {
    return {
      value: null,
      asset: {
        ...base,
        ...noPrice,
        ...balance,
        status: 'unpriced',
        reason: unpricedReason(price, priceRequestFailed),
      },
    };
  }

  const freshness = freshnessOfPrice(price, now, staleAfterMs);
  const value = multiplyAmountByPrice(BigInt(rawBalance), definition.decimals, parsedPrice);

  return {
    value,
    asset: {
      ...base,
      ...balance,
      priceUsd: price.price,
      valueUsd: formatDecimal(value),
      priceSource:
        price.provider && price.providerAssetId
          ? { provider: price.provider, providerAssetId: price.providerAssetId }
          : null,
      priceUpdatedAt: price.updatedAt,
      priceRetrievedAt: price.retrievedAt,
      priceFreshness: freshness,
      status: freshness === 'fresh' ? 'valued' : 'stale',
      reason: price.reason,
    },
  };
}

function unpricedReason(
  price: MarketPrice | undefined,
  priceRequestFailed: boolean,
): ValuationReason {
  if (price?.reason) return price.reason;
  // A price that is present but unusable (for example zero) is an invalid answer.
  if (price) return 'invalid-response';
  return priceRequestFailed ? 'market-data-unavailable' : 'no-market-listing';
}

/** Fresh only when the API says so and the provider time proves it. No time means not provable. */
function freshnessOfPrice(price: MarketPrice, now: number, staleAfterMs: number): PriceFreshness {
  if (price.status !== 'available' || price.freshness !== 'fresh') return 'stale';
  const updatedAt = price.updatedAt ? Date.parse(price.updatedAt) : Number.NaN;
  if (Number.isNaN(updatedAt)) return 'stale';
  return now - updatedAt > staleAfterMs ? 'stale' : 'fresh';
}

function summarizeChain(
  chainId: number,
  entries: readonly { asset: PortfolioValuationAsset; value: Decimal | null }[],
): ChainValuation {
  const fresh = sumDecimals(
    entries.flatMap((e) => (e.asset.status === 'valued' && e.value ? [e.value] : [])),
  );
  const stale = sumDecimals(
    entries.flatMap((e) => (e.asset.status === 'stale' && e.value ? [e.value] : [])),
  );

  return {
    chainId,
    totalValuedUsd: formatDecimal(fresh),
    staleValueUsd: formatDecimal(stale),
    provisionalTotalUsd: formatDecimal(sumDecimals([fresh, stale])),
    counts: countAssets(entries.map((e) => e.asset)),
  };
}

function countAssets(assets: readonly PortfolioValuationAsset[]): ValuationCounts {
  const count = (status: PortfolioValuationAsset['status']) =>
    assets.filter((asset) => asset.status === status).length;
  const valued = count('valued');
  const stale = count('stale');
  return {
    assets: assets.length,
    valued,
    stale,
    priced: valued + stale,
    unpriced: count('unpriced'),
    error: count('error'),
  };
}

function completenessOf(assets: readonly PortfolioValuationAsset[]): ValuationCompleteness {
  // Only a balance that is not zero, or one that is unknown, can be missing from the total.
  const missing = assets.filter(
    (asset) =>
      (asset.status === 'unpriced' && asset.rawBalance !== '0') || asset.status === 'error',
  );
  if (missing.length === 0) return 'complete';

  const hasValue = assets.some(
    (asset) => (asset.status === 'valued' || asset.status === 'stale') && asset.rawBalance !== '0',
  );
  return hasValue ? 'partial' : 'none';
}

function freshnessOf(counts: ValuationCounts): ValuationFreshness {
  if (counts.priced === 0) return null;
  if (counts.stale === 0) return 'fresh';
  return counts.valued === 0 ? 'stale' : 'partially-stale';
}
