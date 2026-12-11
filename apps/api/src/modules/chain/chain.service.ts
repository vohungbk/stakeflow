import { Inject, Injectable } from '@nestjs/common';
import { stakeFlowStakingAbi } from '@stakeflow/contracts';
import { createPublicClient, getAbiItem, http, type PublicClient } from 'viem';
import { sepolia } from 'viem/chains';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';

const RPC_TIMEOUT_MS = 15_000;
const RPC_RETRY_COUNT = 2;

/** Ownership events are not indexed (decision D8). */
export const INDEXED_EVENTS = [
  getAbiItem({ abi: stakeFlowStakingAbi, name: 'Staked' }),
  getAbiItem({ abi: stakeFlowStakingAbi, name: 'Unstaked' }),
  getAbiItem({ abi: stakeFlowStakingAbi, name: 'RewardsClaimed' }),
  getAbiItem({ abi: stakeFlowStakingAbi, name: 'RewardsFunded' }),
  getAbiItem({ abi: stakeFlowStakingAbi, name: 'Paused' }),
  getAbiItem({ abi: stakeFlowStakingAbi, name: 'Unpaused' }),
] as const;

export interface BlockHeader {
  number: bigint;
  hash: `0x${string}`;
  timestamp: bigint;
}

/** The only place that creates an RPC client. */
@Injectable()
export class ChainService {
  private client: PublicClient | undefined;

  constructor(@Inject(ENV) private readonly env: Env) {}

  getChainId(): Promise<number> {
    return this.rpc.getChainId();
  }

  getHeadNumber(): Promise<bigint> {
    // The client caches this value. The cache is off, so every poll sees the current head.
    return this.rpc.getBlockNumber({ cacheTime: 0 });
  }

  async getBlock(blockNumber: bigint): Promise<BlockHeader> {
    const { number, hash, timestamp } = await this.rpc.getBlock({ blockNumber });
    return { number, hash, timestamp };
  }

  async getFinalizedBlockNumber(): Promise<bigint> {
    const block = await this.rpc.getBlock({ blockTag: 'finalized' });
    return block.number;
  }

  getStakingLogs(address: `0x${string}`, fromBlock: bigint, toBlock: bigint) {
    return this.rpc.getLogs({ address, events: INDEXED_EVENTS, fromBlock, toBlock });
  }

  private get rpc(): PublicClient {
    if (!this.env.SEPOLIA_RPC_URL) throw new Error('SEPOLIA_RPC_URL is not set');

    this.client ??= createPublicClient({
      chain: sepolia,
      transport: http(this.env.SEPOLIA_RPC_URL, {
        timeout: RPC_TIMEOUT_MS,
        retryCount: RPC_RETRY_COUNT,
      }),
    });
    return this.client;
  }
}

export type StakingLog = Awaited<ReturnType<ChainService['getStakingLogs']>>[number];
