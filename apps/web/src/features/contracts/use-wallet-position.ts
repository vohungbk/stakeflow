'use client';

import { useReadContracts } from 'wagmi';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { CHAIN_ID } from '@/lib/constants';
import { deployment, stakingAbi, tokenAbi, type Deployment } from '@/lib/contracts';
import { CONTRACT_SCOPE, READ_STALE_TIME } from './query';
import { toRead } from './read';

function positionContracts(addresses: Deployment, account: `0x${string}`) {
  const staking = { address: addresses.staking, abi: stakingAbi, chainId: CHAIN_ID };

  return [
    {
      address: addresses.stakingToken,
      abi: tokenAbi,
      chainId: CHAIN_ID,
      functionName: 'balanceOf',
      args: [account],
    },
    { ...staking, functionName: 'stakedBalance', args: [account] },
    { ...staking, functionName: 'pendingRewards', args: [account] },
  ] as const;
}

/**
 * Values of the connected account. Nothing is read without a wallet on Sepolia. The account is
 * part of the query key, so an account change reads again.
 */
export function useWalletPosition() {
  const wallet = useWallet();
  const account =
    wallet.status === 'connected' && readiness(wallet) === 'ready' ? wallet.address : undefined;
  const enabled = Boolean(deployment && account);

  const { data, isPending, isFetching } = useReadContracts({
    contracts: deployment && account ? positionContracts(deployment, account) : undefined,
    scopeKey: CONTRACT_SCOPE,
    query: { enabled, staleTime: READ_STALE_TIME },
  });
  const pending = enabled && isPending;
  const results = enabled ? data : undefined;

  return {
    walletBalance: toRead(results?.[0], pending),
    stakedBalance: toRead(results?.[1], pending),
    pendingRewards: toRead(results?.[2], pending),
    failed: enabled && !pending && (!data || data.some((item) => item.status === 'failure')),
    isFetching,
  };
}
