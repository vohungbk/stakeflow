import { Inject, Injectable } from '@nestjs/common';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { decodeStakingLog } from './event-decoder.js';
import type { EventBatch } from './event-fetcher.service.js';

/** Turns fetched logs into database rows, in chain order. */
@Injectable()
export class EventProcessorService {
  constructor(@Inject(ENV) private readonly env: Env) {}

  toRows({ logs }: EventBatch): Prisma.IndexedEventCreateManyInput[] {
    return [...logs]
      .sort((a, b) =>
        a.log.blockNumber === b.log.blockNumber
          ? a.log.logIndex - b.log.logIndex
          : a.log.blockNumber < b.log.blockNumber
            ? -1
            : 1,
      )
      .map(({ log, blockTime }) => ({
        ...decodeStakingLog(log),
        chainId: this.env.INDEXER_CHAIN_ID,
        contractAddress: log.address.toLowerCase(),
        transactionHash: log.transactionHash,
        transactionIndex: log.transactionIndex,
        logIndex: log.logIndex,
        blockNumber: log.blockNumber,
        blockHash: log.blockHash,
        blockTime,
      }));
  }
}
