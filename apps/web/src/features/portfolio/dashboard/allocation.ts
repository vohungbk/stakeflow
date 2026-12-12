// Pure module. Allocation of the priced part of a portfolio, from the M5.4 valuation.

import { parseDecimal, shareInBasisPoints, sumDecimals, formatDecimal } from '../decimal';
import type { PortfolioValuation } from '../valuation-types';

export interface AllocationSlice {
  assetId: string;
  symbol: string;
  name: string;
  /** Exact USD value. */
  valueUsd: string;
  /** Cut to basis points (1 = 0.01%). */
  basisPoints: number;
  isStale: boolean;
}

export interface Allocation {
  /** Assets with a USD value above zero, largest first. */
  slices: AllocationSlice[];
  /** Sum of the slices. It is the denominator of every share. */
  totalUsd: string;
  /** Assets with a balance that are not in the allocation (no price, or unreadable). */
  excludedCount: number;
}

/**
 * Only assets with a valid USD value above zero count. Unpriced assets are left out of the
 * denominator and are counted in `excludedCount`. Stale values are included and flagged.
 */
export function allocate(valuation: PortfolioValuation): Allocation {
  const priced = valuation.assets.flatMap((asset) => {
    const value = asset.valueUsd ? parseDecimal(asset.valueUsd) : undefined;
    return value && value.coefficient > 0n ? [{ asset, value }] : [];
  });
  const total = sumDecimals(priced.map((item) => item.value));

  const slices = priced
    .map(({ asset, value }) => ({
      assetId: asset.assetId,
      symbol: asset.symbol,
      name: asset.name,
      valueUsd: formatDecimal(value),
      basisPoints: shareInBasisPoints(value, total),
      isStale: asset.status === 'stale',
    }))
    .sort((a, b) => b.basisPoints - a.basisPoints || a.symbol.localeCompare(b.symbol));

  const excludedCount = valuation.assets.filter(
    (asset) =>
      (asset.status === 'unpriced' && asset.rawBalance !== '0') || asset.status === 'error',
  ).length;

  return { slices, totalUsd: formatDecimal(total), excludedCount };
}

/** `62.95%`. Cut, so the shares never add up to more than 100%. */
export function formatShare(basisPoints: number): string {
  return `${(basisPoints / 100).toFixed(2)}%`;
}
