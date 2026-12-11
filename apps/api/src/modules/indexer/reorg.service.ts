import { Injectable, Logger } from '@nestjs/common';
import { ChainService } from '../chain/chain.service.js';
import type { IndexerCheckpoint } from '../../generated/prisma/client.js';
import { IndexerStoreService } from './indexer-store.service.js';

/** A finalized block changed. This needs a person, so the indexer stops. */
export class FinalizedReorgError extends Error {
  override name = 'FinalizedReorgError';
}

/** Reorganization detection, rollback and finality (ADR 0004, decision D7). */
@Injectable()
export class ReorgService {
  private readonly logger = new Logger(ReorgService.name);

  constructor(
    private readonly chain: ChainService,
    private readonly store: IndexerStoreService,
  ) {}

  /** Returns true after a rollback. The caller then reads the checkpoint again. */
  async rollbackIfReorganized(checkpoint: IndexerCheckpoint): Promise<boolean> {
    const block = await this.chain.getBlock(checkpoint.blockNumber);
    if (block.hash === checkpoint.blockHash) return false;

    this.logger.warn(
      `Reorganization detected at block ${checkpoint.blockNumber}: ` +
        `stored ${checkpoint.blockHash}, chain ${block.hash}`,
    );
    await this.rollback(checkpoint);
    return true;
  }

  /** Marks rows up to the finalized block, after their block hashes are checked. */
  async finalize(checkpoint: IndexerCheckpoint): Promise<void> {
    const finalized = await this.chain.getFinalizedBlockNumber();
    const upTo = finalized < checkpoint.blockNumber ? finalized : checkpoint.blockNumber;
    if (checkpoint.lastFinalizedBlock !== null && upTo <= checkpoint.lastFinalizedBlock) return;

    for (const stored of await this.store.getUnfinalizedBlocks(upTo)) {
      const block = await this.chain.getBlock(stored.blockNumber);
      if (block.hash !== stored.blockHash) {
        this.logger.warn(`Reorganization detected at block ${stored.blockNumber}`);
        await this.rollback(checkpoint);
        return;
      }
    }

    await this.store.markFinalized(await this.chain.getBlock(upTo));
    this.logger.log(`Finalized up to block ${upTo}`);
  }

  private async rollback(checkpoint: IndexerCheckpoint): Promise<void> {
    const { lastFinalizedBlock, lastFinalizedBlockHash } = checkpoint;

    if (lastFinalizedBlock !== null && lastFinalizedBlockHash !== null) {
      const block = await this.chain.getBlock(lastFinalizedBlock);
      if (block.hash !== lastFinalizedBlockHash) {
        throw new FinalizedReorgError(
          `Finalized block ${lastFinalizedBlock} changed. Check the RPC provider, then clear ` +
            'the indexed events and the checkpoint to index again.',
        );
      }
    }

    const removed = await this.store.rewind(checkpoint);
    this.logger.warn(
      `Rolled back ${removed} event(s) to ${lastFinalizedBlock === null ? 'the start block' : `block ${lastFinalizedBlock}`}`,
    );
  }
}
