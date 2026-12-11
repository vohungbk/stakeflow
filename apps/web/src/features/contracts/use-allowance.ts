'use client';

import { useReadContracts } from 'wagmi';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { CHAIN_ID } from '@/lib/constants';
import { deployment, tokenAbi, type Deployment } from '@/lib/contracts';
import { CONTRACT_SCOPE, READ_STALE_TIME } from './query';
import { toRead } from './read';

function allowanceContracts(addresses: Deployment, owner: `0x${string}`) {
  return [
    {
      address: addresses.stakingToken,
      abi: tokenAbi,
      chainId: CHAIN_ID,
      functionName: 'allowance',
      args: [owner, addresses.staking],
    },
  ] as const;
}

/** How much of the staking token the pool may move for the connected account. */
export function useAllowance() {
  const wallet = useWallet();
  const account =
    wallet.status === 'connected' && readiness(wallet) === 'ready' ? wallet.address : undefined;
  const enabled = Boolean(deployment && account);

  const { data, isPending, isFetching } = useReadContracts({
    contracts: deployment && account ? allowanceContracts(deployment, account) : undefined,
    scopeKey: CONTRACT_SCOPE,
    query: { enabled, staleTime: READ_STALE_TIME },
  });
  const pending = enabled && isPending;

  return {
    allowance: toRead(enabled ? data?.[0] : undefined, pending),
    failed: enabled && !pending && (!data || data.some((item) => item.status === 'failure')),
    isFetching,
  };
}
