import { Inject, Injectable } from '@nestjs/common';
import type { BlockHeader } from '../chain/chain.service.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../database/prisma.service.js';
import type { IndexerCheckpoint, Prisma } from '../../generated/prisma/client.js';

/**
 * Persistence of events and checkpoint, scoped to one chain and contract. This module is the only
 * writer of both tables. Swaps found in the same block range are stored with them. Every change that touches both runs in one database transaction.
 */
@Injectable()
export class IndexerStoreService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private get scope() {
    return {
      chainId: this.env.INDEXER_CHAIN_ID,
      contractAddress: this.env.INDEXER_STAKING_ADDRESS.toLowerCase(),
    };
  }

  getCheckpoint(): Promise<IndexerCheckpoint | null> {
    return this.prisma.indexerCheckpoint.findUnique({
      where: { chainId_contractAddress: this.scope },
    });
  }

  /** Inserts the events and moves the checkpoint. Returns the number of new rows. */
  async saveBatch(
    rows: Prisma.IndexedEventCreateManyInput[],
    endBlock: BlockHeader,
    swaps: Prisma.SwapTransactionCreateManyInput[],
  ): Promise<number> {
    const position = { blockNumber: endBlock.number, blockHash: endBlock.hash };

    const [inserted] = await this.prisma.$transaction([
      // The unique key on chain, transaction hash and log index drops repeated events.
      this.prisma.indexedEvent.createMany({ data: rows, skipDuplicates: true }),
      // Unique on chain and hash, so a swap the app already registered stays one row.
      this.prisma.swapTransaction.createMany({ data: swaps, skipDuplicates: true }),
      this.prisma.indexerCheckpoint.upsert({
        where: { chainId_contractAddress: this.scope },
        create: { ...this.scope, ...position },
        update: position,
      }),
    ]);

    return inserted.count;
  }

  /** Blocks of the not yet finalized rows, up to and including `upTo`. */
  getUnfinalizedBlocks(upTo: bigint) {
    return this.prisma.indexedEvent.findMany({
      where: { ...this.scope, finalized: false, blockNumber: { lte: upTo } },
      distinct: ['blockNumber', 'blockHash'],
      select: { blockNumber: true, blockHash: true },
      orderBy: { blockNumber: 'asc' },
    });
  }

  async markFinalized(block: BlockHeader): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.indexedEvent.updateMany({
        where: { ...this.scope, finalized: false, blockNumber: { lte: block.number } },
        data: { finalized: true },
      }),
      this.prisma.indexerCheckpoint.update({
        where: { chainId_contractAddress: this.scope },
        data: { lastFinalizedBlock: block.number, lastFinalizedBlockHash: block.hash },
      }),
    ]);
  }

  /**
   * Removes everything above the last finalized block. Without a finalized block, removes all
   * rows and the checkpoint, so indexing starts again from the start block.
   * Returns the number of removed rows.
   */
  async rewind(checkpoint: IndexerCheckpoint): Promise<number> {
    const { lastFinalizedBlock, lastFinalizedBlockHash } = checkpoint;
    const where = { chainId_contractAddress: this.scope };

    if (lastFinalizedBlock === null || lastFinalizedBlockHash === null) {
      const [removed] = await this.prisma.$transaction([
        this.prisma.indexedEvent.deleteMany({ where: this.scope }),
        this.prisma.indexerCheckpoint.delete({ where }),
      ]);
      return removed.count;
    }

    const [removed] = await this.prisma.$transaction([
      this.prisma.indexedEvent.deleteMany({
        where: { ...this.scope, blockNumber: { gt: lastFinalizedBlock } },
      }),
      this.prisma.indexerCheckpoint.update({
        where,
        data: { blockNumber: lastFinalizedBlock, blockHash: lastFinalizedBlockHash },
      }),
    ]);
    return removed.count;
  }
}
