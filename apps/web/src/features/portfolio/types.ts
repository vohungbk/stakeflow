import type { MetadataCheck } from './metadata';
import type { AssetType, SupportedAsset } from './registry-schema';

/**
 * Portfolio asset model. Raw amounts are decimal strings and are never converted to a JavaScript
 * number. Convert with `BigInt(rawBalance)` when math is needed.
 *
 * The model has no API counterpart yet. Balances are read in the browser, so it lives in the web
 * app. Move it to `@stakeflow/shared` when a backend endpoint needs it.
 */

/** An entry of the Supported Assets Registry. */
export type PortfolioAssetDefinition = SupportedAsset;

/** A balance that was read. */
export interface PortfolioAsset {
  id: string;
  chainId: number;
  /** Checksummed address of the wallet. */
  walletAddress: `0x${string}`;
  /** Checksummed token address. Null for the native asset. */
  contractAddress: `0x${string}` | null;
  isNative: boolean;
  assetType: AssetType;
  /** Canonical values from the registry. */
  symbol: string;
  name: string;
  displayName: string;
  decimals: number;
  order: number;
  /** Registry metadata compared with the contract. Native assets use the chain config. */
  metadata: MetadataCheck | { status: 'verified'; source: 'chain' };
  /** Exact amount in the smallest unit, as a base-10 string. */
  rawBalance: string;
  /** Exact amount in whole units, with no rounding. Cut it for display. */
  formattedBalance: string;
}

/** Result for one asset. One failed asset does not affect the others. */
export type PortfolioAssetResult =
  | { status: 'loading'; definition: PortfolioAssetDefinition }
  /** `reason` says why the balance cannot be shown. */
  | {
      status: 'error';
      definition: PortfolioAssetDefinition;
      reason: 'read-failed' | 'decimals-unverified';
    }
  | { status: 'ready'; definition: PortfolioAssetDefinition; asset: PortfolioAsset };

export type PortfolioState =
  /** No wallet is connected. Nothing is read. */
  | 'disconnected'
  | 'connecting'
  /** The wallet is on a chain with no supported assets. Nothing is read. */
  | 'unsupported-network'
  | 'ready';
