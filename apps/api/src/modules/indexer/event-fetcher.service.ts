import { Inject, Injectable } from '@nestjs/common';
import { ChainService, type BlockHeader, type StakingLog } from '../chain/chain.service.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { blockWindows, readWindows } from './block-windows.js';

export interface EventBatch {
  logs: { log: StakingLog; blockTime: Date }[];
  endBlock: BlockHeader;
}

@Injectable()
export class EventFetcherService {
  constructor(
    private readonly chain: ChainService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /**
   * Reads one block range with one log query per window, at most `concurrency` at once. Throws when the chain changes while reading, or when the RPC answers
   * are not consistent with each other. The caller then reads the range again.
   */
  async fetch(
    fromBlock: bigint,
    toBlock: bigint,
    windowSize: bigint,
    concurrency: number,
  ): Promise<EventBatch> {
    const endBlock = await this.chain.getBlock(toBlock);
    const found = await readWindows(
      blockWindows(fromBlock, toBlock, windowSize),
      concurrency,
      (window) =>
        this.chain.getStakingLogs(
          this.env.INDEXER_STAKING_ADDRESS,
          window.fromBlock,
          window.toBlock,
        ),
    );
    const logs = found.flat();

    const headers = new Map<bigint, BlockHeader>([[endBlock.number, endBlock]]);
    const result: EventBatch['logs'] = [];

    for (const log of logs) {
      let header = headers.get(log.blockNumber);
      if (!header) {
        header = await this.chain.getBlock(log.blockNumber);
        headers.set(header.number, header);
      }
      if (log.removed || header.hash !== log.blockHash) {
        throw new Error(`Block ${log.blockNumber} changed while its logs were read`);
      }
      result.push({ log, blockTime: new Date(Number(header.timestamp) * 1000) });
    }

    if ((await this.chain.getBlock(toBlock)).hash !== endBlock.hash) {
      throw new Error(`Block ${toBlock} changed while the range was read`);
    }

    return { logs: result, endBlock };
  }
}
