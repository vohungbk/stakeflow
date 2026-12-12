'use client';

import { useCallback, useMemo } from 'react';
import { formatUnits, getAddress } from 'viem';
import { useBalance, useReadContracts } from 'wagmi';
import { CONTRACT_SCOPE, READ_STALE_TIME } from '@/features/contracts/query';
import { useWallet } from '@/features/wallet/use-wallet';
import { tokenAbi } from '@/lib/contracts';
import { isSupportedChain, supportedAssets, type ConfiguredChainId } from './assets';
import { checkTokenMetadata } from './metadata';
import type {
  PortfolioAsset,
  PortfolioAssetDefinition,
  PortfolioAssetResult,
  PortfolioState,
} from './types';

/** Calls per token, in order: balanceOf, name, symbol, decimals. */
const CALLS_PER_TOKEN = 4;

interface ChainTarget {
  chainId: ConfiguredChainId;
  account: `0x${string}`;
}

/**
 * Balances of the connected wallet for the assets of its chain.
 *
 * - Nothing is read without a wallet on a supported chain.
 * - The account and chain are part of every query key, so a change reads again and the result of
 *   the old account or chain is never shown.
 * - The native balance and each token call fail on their own (`allowFailure`).
 * - Reads are cached for `READ_STALE_TIME`. There is no polling.
 */
export function usePortfolioAssets() {
  const wallet = useWallet();

  const walletAddress = wallet.status === 'connected' ? wallet.address : undefined;
  const walletChainId = wallet.status === 'connected' ? wallet.chainId : undefined;
  const target = useMemo<ChainTarget | undefined>(
    () =>
      walletAddress && isSupportedChain(walletChainId)
        ? { chainId: walletChainId, account: getAddress(walletAddress) }
        : undefined,
    [walletAddress, walletChainId],
  );

  let state: PortfolioState = 'disconnected';
  if (wallet.status === 'connecting') state = 'connecting';
  else if (wallet.status === 'connected') state = target ? 'ready' : 'unsupported-network';

  const definitions = useMemo(() => (target ? supportedAssets(target.chainId) : []), [target]);
  const tokens = useMemo(() => definitions.filter((item) => !item.isNative), [definitions]);

  const nativeQuery = useBalance({
    address: target?.account,
    chainId: target?.chainId,
    scopeKey: CONTRACT_SCOPE,
    query: { enabled: Boolean(target), staleTime: READ_STALE_TIME },
  });

  const tokenContracts = useMemo(
    () =>
      target
        ? tokens.flatMap((item) => {
            const base = {
              address: item.contractAddress as `0x${string}`,
              abi: tokenAbi,
              chainId: target.chainId,
            };
            return [
              { ...base, functionName: 'balanceOf', args: [target.account] },
              { ...base, functionName: 'name' },
              { ...base, functionName: 'symbol' },
              { ...base, functionName: 'decimals' },
            ] as const;
          })
        : [],
    [target, tokens],
  );

  const tokenQuery = useReadContracts({
    contracts: tokenContracts,
    allowFailure: true,
    scopeKey: CONTRACT_SCOPE,
    query: { enabled: Boolean(target) && tokens.length > 0, staleTime: READ_STALE_TIME },
  });
  const tokenData = tokenQuery.data as readonly CallResult[] | undefined;

  const { refetch: refetchNative } = nativeQuery;
  const { refetch: refetchTokens } = tokenQuery;
  const refetch = useCallback(async () => {
    await Promise.all([refetchNative(), tokens.length > 0 ? refetchTokens() : undefined]);
  }, [refetchNative, refetchTokens, tokens.length]);

  const items: PortfolioAssetResult[] = target
    ? definitions.map((definition) => {
        if (definition.isNative) {
          return nativeResult(definition, target.account, nativeQuery);
        }
        const index = tokens.indexOf(definition);
        return tokenResult(
          definition,
          target.account,
          tokenData?.slice(index * CALLS_PER_TOKEN, (index + 1) * CALLS_PER_TOKEN),
          tokenQuery.isPending,
        );
      })
    : [];

  const isLoading = items.some((item) => item.status === 'loading');
  const hasErrors = items.some((item) => item.status === 'error');
  const ready = items.filter(
    (item): item is Extract<PortfolioAssetResult, { status: 'ready' }> => item.status === 'ready',
  );
  // Empty means every asset was read and every balance is zero.
  const isEmpty =
    state === 'ready' &&
    !isLoading &&
    !hasErrors &&
    ready.every((item) => BigInt(item.asset.rawBalance) === 0n);

  return {
    state,
    chainId: target?.chainId,
    /** Checksummed address of the wallet that was read. */
    walletAddress: target?.account,
    /** One result per supported asset of the wallet chain. Empty without a usable wallet. */
    items,
    /** Assets that were read successfully. */
    assets: ready.map((item) => item.asset),
    isLoading,
    hasErrors,
    isEmpty,
    isFetching: nativeQuery.isFetching || tokenQuery.isFetching,
    refetch,
  };
}

function nativeResult(
  definition: PortfolioAssetDefinition,
  account: `0x${string}`,
  query: { data?: { value: bigint }; isPending: boolean },
): PortfolioAssetResult {
  const { data, isPending } = query;
  if (!data) {
    return isPending
      ? { status: 'loading', definition }
      : { status: 'error', definition, reason: 'read-failed' };
  }
  // Native metadata is the registry value, which comes from the chain definition.
  return {
    status: 'ready',
    definition,
    asset: buildAsset(definition, account, data.value, { status: 'verified', source: 'chain' }),
  };
}

type CallResult = { status: 'success'; result: unknown } | { status: 'failure'; error: Error };

function tokenResult(
  definition: PortfolioAssetDefinition,
  account: `0x${string}`,
  results: readonly CallResult[] | undefined,
  isPending: boolean,
): PortfolioAssetResult {
  if (!results) {
    return isPending
      ? { status: 'loading', definition }
      : { status: 'error', definition, reason: 'read-failed' };
  }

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
