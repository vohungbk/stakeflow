import { mockErc20Abi, stakeFlowStakingAbi } from '@stakeflow/contracts';
import record from '@stakeflow/contracts/deployments/11155111.json';
import { isAddress } from 'viem';
import { CHAIN_ID } from './constants';

export { mockErc20Abi as tokenAbi, stakeFlowStakingAbi as stakingAbi };

export interface Deployment {
  stakingToken: `0x${string}`;
  rewardToken: `0x${string}`;
  staking: `0x${string}`;
}

function readDeployment(): Deployment | undefined {
  const stakingToken = record.contracts?.stakingToken?.address;
  const rewardToken = record.contracts?.rewardToken?.address;
  const staking = record.contracts?.staking?.address;

  if (record.chainId !== CHAIN_ID) return undefined;
  if (!stakingToken || !isAddress(stakingToken)) return undefined;
  if (!rewardToken || !isAddress(rewardToken)) return undefined;
  if (!staking || !isAddress(staking)) return undefined;

  return { stakingToken, rewardToken, staking };
}

/** Undefined when the deployment record is incomplete or for another chain. */
export const deployment = readDeployment();
