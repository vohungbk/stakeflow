'use client';

import { useReadContracts } from 'wagmi';
import { CHAIN_ID } from '@/lib/constants';
import { deployment, tokenAbi, type Deployment } from '@/lib/contracts';
import { CONTRACT_SCOPE, READ_STALE_TIME } from './query';
import { toRead } from './read';

function rewardContracts(addresses: Deployment, account: `0x${string}`) {
  const token = { address: addresses.rewardToken, abi: tokenAbi, chainId: CHAIN_ID };

  return [
    { ...token, functionName: 'balanceOf', args: [account] },
    { ...token, functionName: 'allowance', args: [account, addresses.staking] },
  ] as const;
}

/** Reward token balance of the account, and how much of it the pool may move. */
export function useRewardWallet(account: `0x${string}`) {
  const { data, isPending, isFetching } = useReadContracts({
    contracts: deployment ? rewardContracts(deployment, account) : undefined,
    scopeKey: CONTRACT_SCOPE,
    query: { enabled: Boolean(deployment), staleTime: READ_STALE_TIME },
  });
  const pending = Boolean(deployment) && isPending;

  return {
    balance: toRead(data?.[0], pending),
    allowance: toRead(data?.[1], pending),
    failed: !pending && (!data || data.some((item) => item.status === 'failure')),
    isFetching,
  };
}
