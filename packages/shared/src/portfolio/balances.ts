// Pure module. Turns raw balance reads into portfolio asset results, for the web app and the API.

import { formatUnits } from 'viem';
import { checkTokenMetadata } from './metadata.js';
import type { PortfolioAsset, PortfolioAssetDefinition, PortfolioAssetResult } from './types.js';

/** The outcome of one contract call that may fail on its own. */
export type CallResult =
  { status: 'success'; result: unknown } | { status: 'failure'; error: Error };

/** The native balance. `value` is undefined when it could not be read. */
export function nativeAssetResult(
  definition: PortfolioAssetDefinition,
  account: `0x${string}`,
  value: bigint | undefined,
): PortfolioAssetResult {
  if (value === undefined) return { status: 'error', definition, reason: 'read-failed' };

  // Native metadata is the registry value, which comes from the chain definition.
  return {
    status: 'ready',
    definition,
    asset: buildAsset(definition, account, value, { status: 'verified', source: 'chain' }),
  };
}

/** A token balance from the results of `balanceOf`, `name`, `symbol` and `decimals`, in order. */
export function tokenAssetResult(
  definition: PortfolioAssetDefinition,
  account: `0x${string}`,
  results: readonly CallResult[],
): PortfolioAssetResult {
  const [balance, name, symbol, decimals] = results;
  if (balance?.status !== 'success' || typeof balance.result !== 'bigint') {
    return { status: 'error', definition, reason: 'read-failed' };
  }

  const metadata = checkTokenMetadata(definition, { name, symbol, decimals });
  // The balance is formatted with the registry decimals, so the contract must confirm them.
  if (metadata.onchain.decimals !== definition.decimals) {
    return { status: 'error', definition, reason: 'decimals-unverified' };
  }

  return {
    status: 'ready',
    definition,
    asset: buildAsset(definition, account, balance.result, metadata),
  };
}

function buildAsset(
  definition: PortfolioAssetDefinition,
  account: `0x${string}`,
  value: bigint,
  metadata: PortfolioAsset['metadata'],
): PortfolioAsset {
  return {
    id: definition.id,
    chainId: definition.chainId,
    walletAddress: account,
    contractAddress: definition.contractAddress,
    isNative: definition.isNative,
    assetType: definition.type,
    symbol: definition.symbol,
    name: definition.name,
    displayName: definition.displayName,
    decimals: definition.decimals,
    order: definition.order,
    metadata,
    rawBalance: value.toString(),
    formattedBalance: formatUnits(value, definition.decimals),
  };
}
