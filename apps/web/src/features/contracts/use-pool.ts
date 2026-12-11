'use client';

import { useReadContracts } from 'wagmi';
import { CHAIN_ID } from '@/lib/constants';
import { deployment, stakingAbi, tokenAbi, type Deployment } from '@/lib/contracts';
import { CONTRACT_SCOPE, READ_STALE_TIME } from './query';
import { toRead, type Read } from './read';

export interface Token {
  name: Read<string>;
  symbol: Read<string>;
  decimals: Read<number>;
}

function poolContracts(addresses: Deployment) {
  const stakingToken = { address: addresses.stakingToken, abi: tokenAbi, chainId: CHAIN_ID };
  const rewardToken = { address: addresses.rewardToken, abi: tokenAbi, chainId: CHAIN_ID };
  const staking = { address: addresses.staking, abi: stakingAbi, chainId: CHAIN_ID };

  return [
    { ...stakingToken, functionName: 'name' },
    { ...stakingToken, functionName: 'symbol' },
    { ...stakingToken, functionName: 'decimals' },
    { ...rewardToken, functionName: 'name' },
    { ...rewardToken, functionName: 'symbol' },
    { ...rewardToken, functionName: 'decimals' },
    { ...staking, functionName: 'stakingToken' },
    { ...staking, functionName: 'rewardToken' },
    { ...staking, functionName: 'totalStaked' },
    { ...staking, functionName: 'availableRewards' },
    { ...staking, functionName: 'rewardRate' },
    { ...staking, functionName: 'paused' },
    { ...staking, functionName: 'owner' },
  ] as const;
}

/** Public pool and token values. No wallet is needed. */
export function usePool() {
  const { data, isPending, isFetching } = useReadContracts({
    contracts: deployment ? poolContracts(deployment) : undefined,
    scopeKey: CONTRACT_SCOPE,
    query: { enabled: Boolean(deployment), staleTime: READ_STALE_TIME },
  });
  const pending = Boolean(deployment) && isPending;

  const stakingToken: Token = {
    name: toRead(data?.[0], pending),
    symbol: toRead(data?.[1], pending),
    decimals: toRead(data?.[2], pending),
  };
  const rewardToken: Token = {
    name: toRead(data?.[3], pending),
    symbol: toRead(data?.[4], pending),
    decimals: toRead(data?.[5], pending),
  };

  return {
    stakingToken,
    rewardToken,
    stakingTokenAddress: toRead(data?.[6], pending),
    rewardTokenAddress: toRead(data?.[7], pending),
    totalStaked: toRead(data?.[8], pending),
    availableRewards: toRead(data?.[9], pending),
    rewardRate: toRead(data?.[10], pending),
    paused: toRead(data?.[11], pending),
    owner: toRead(data?.[12], pending),
    failed: !pending && (!data || data.some((item) => item.status === 'failure')),
    isFetching,
  };
}
