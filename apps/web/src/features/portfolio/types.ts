/**
 * Portfolio asset model. Raw amounts are decimal strings and are never converted to a JavaScript
 * number. Convert with `BigInt(rawBalance)` when math is needed.
 *
 * The model has no API counterpart yet. Balances are read in the browser, so it lives in the web
 * app. Move it to `@stakeflow/shared` when a backend endpoint needs it.
 */

/** Static description of an asset the portfolio supports. Metadata is read on-chain. */
export interface PortfolioAssetDefinition {
  /** Stable key: `<chainId>:native` or `<chainId>:<lowercase token address>`. */
  id: string;
  chainId: number;
  /** Null for the native asset. Otherwise a checksummed address. */
  contractAddress: `0x${string}` | null;
  isNative: boolean;
}

/** A balance that was read. */
export interface PortfolioAsset {
  id: string;
  chainId: number;
  /** Checksummed address of the wallet. */
  walletAddress: `0x${string}`;
  /** Checksummed token address. Null for the native asset. */
  contractAddress: `0x${string}` | null;
  isNative: boolean;
  symbol: string;
  name: string;
  decimals: number;
  /** Exact amount in the smallest unit, as a base-10 string. */
  rawBalance: string;
  /** Exact amount in whole units, with no rounding. Cut it for display. */
  formattedBalance: string;
}

/** Result for one asset. One failed asset does not affect the others. */
export type PortfolioAssetResult =
  | { status: 'loading'; definition: PortfolioAssetDefinition }
  | { status: 'error'; definition: PortfolioAssetDefinition }
  | { status: 'ready'; definition: PortfolioAssetDefinition; asset: PortfolioAsset };

export type PortfolioState =
  /** No wallet is connected. Nothing is read. */
  | 'disconnected'
  | 'connecting'
  /** The wallet is on a chain with no supported assets. Nothing is read. */
  | 'unsupported-network'
  | 'ready';
