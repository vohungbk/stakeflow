import type { MarketPriceReason, QuoteCurrency } from '@stakeflow/shared';

/**
 * Portfolio valuation model (M5.4). Amounts and prices are decimal strings, never JavaScript
 * numbers. `null` means "not available". It never means zero.
 */

/**
 * - `valued`: balance and a fresh price are available.
 * - `stale`: the price is older than the freshness threshold. The value is the last known one.
 * - `unpriced`: the balance was read, but there is no reliable market price.
 * - `error`: the balance could not be read, so nothing can be valued.
 */
export type ValuationStatus = 'valued' | 'unpriced' | 'stale' | 'error';

export type PriceFreshness = 'fresh' | 'stale';

/** Why an asset is `unpriced` or `error`. */
export type ValuationReason =
  | MarketPriceReason
  /** The price request failed and there is no earlier answer to use. */
  | 'market-data-unavailable'
  | 'read-failed'
  | 'decimals-unverified';

export interface PriceSource {
  provider: 'coingecko';
  /** Identifier of the asset at the provider. Never a symbol. */
  providerAssetId: string;
}

export interface PortfolioValuationAsset {
  /** Registry asset ID: `<chainId>:native` or `<chainId>:<lowercase address>`. */
  assetId: string;
  chainId: number;
  /** Checksummed. */
  walletAddress: `0x${string}`;
  /** Checksummed. Null for the native asset. */
  contractAddress: `0x${string}` | null;
  isNative: boolean;
  symbol: string;
  name: string;
  decimals: number;
  /** Exact, in the smallest unit. Null when the balance could not be read. */
  rawBalance: string | null;
  /** Exact, in whole units. Null when the balance could not be read. */
  formattedBalance: string | null;
  quote: QuoteCurrency;
  /** USD per whole unit. Null when there is no reliable price. */
  priceUsd: string | null;
  /** `rawBalance` x `priceUsd`, exact. Null unless the status is `valued` or `stale`. */
  valueUsd: string | null;
  priceSource: PriceSource | null;
  /** When the provider updated the price. ISO 8601. */
  priceUpdatedAt: string | null;
  /** When StakeFlow read the price from the provider. ISO 8601. */
  priceRetrievedAt: string | null;
  priceFreshness: PriceFreshness | null;
  status: ValuationStatus;
  /** Set for `unpriced` and `error`, and for a price that is served after a failed refresh. */
  reason: ValuationReason | null;
}

export interface ValuationCounts {
  /** Supported assets of the chain. */
  assets: number;
  /** Fresh price and a balance. */
  valued: number;
  stale: number;
  /** `valued` + `stale`. */
  priced: number;
  unpriced: number;
  error: number;
}

/**
 * - `complete`: every balance that is not zero has a price.
 * - `partial`: some balance has no price or could not be read.
 * - `none`: a balance exists, and none of them has a price.
 *
 * A zero balance never makes a valuation partial, because its value is zero at any price.
 */
export type ValuationCompleteness = 'complete' | 'partial' | 'none';

/** Freshness of the prices behind the totals. Null when no asset is priced. */
export type ValuationFreshness = 'fresh' | 'partially-stale' | 'stale' | null;

export interface ChainValuation {
  chainId: number;
  totalValuedUsd: string;
  staleValueUsd: string;
  provisionalTotalUsd: string;
  counts: ValuationCounts;
}

export interface PortfolioValuation {
  walletAddress: `0x${string}`;
  /** Chain of the wallet. More chains add entries to `chains`. */
  chainId: number;
  quote: QuoteCurrency;
  /** One entry per supported asset, in display order. Unpriced assets are included. */
  assets: PortfolioValuationAsset[];
  /** Sum of the assets with a fresh price. Never includes a stale price or an unpriced asset. */
  totalValuedUsd: string;
  /** Sum of the assets whose price is stale. */
  staleValueUsd: string;
  /** `totalValuedUsd` + `staleValueUsd`. Show it as stale when `freshness` is not `fresh`. */
  provisionalTotalUsd: string;
  completeness: ValuationCompleteness;
  freshness: ValuationFreshness;
  counts: ValuationCounts;
  /** Totals per chain. All chains together equal the totals above. */
  chains: ChainValuation[];
  /** ISO 8601. */
  generatedAt: string;
}
