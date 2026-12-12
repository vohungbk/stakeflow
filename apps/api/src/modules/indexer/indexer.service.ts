import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';
import { ChainService } from '../chain/chain.service.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { describeError } from './describe-error.js';
import { EventFetcherService } from './event-fetcher.service.js';
import { EventProcessorService } from './event-processor.service.js';
import { IndexerStoreService } from './indexer-store.service.js';
import { FinalizedReorgError, ReorgService } from './reorg.service.js';
import { SwapIndexerService } from './swap-indexer.service.js';

const MAX_BACKOFF_MS = 60_000;

export type IndexerState = 'disabled' | 'starting' | 'syncing' | 'synced' | 'error' | 'halted';

class WrongChainError extends Error {
  override name = 'WrongChainError';
}

/** The polling loop. One instance only (ADR 0001). */
@Injectable()
export class IndexerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(IndexerService.name);
  private readonly abort = new AbortController();
  private loop: Promise<void> | undefined;

  private chainVerified = false;
  private blockRange: bigint;
  private failures = 0;
  private state: IndexerState = 'disabled';
  private headBlock: bigint | null = null;
  private lastProcessedBlock: bigint | null = null;
  private lastFinalizedBlock: bigint | null = null;
  private lastError: string | null = null;
  private lastSuccessAt: Date | null = null;

  constructor(
    private readonly chain: ChainService,
    private readonly fetcher: EventFetcherService,
    private readonly processor: EventProcessorService,
    private readonly store: IndexerStoreService,
    private readonly reorg: ReorgService,
    private readonly swaps: SwapIndexerService,
    @Inject(ENV) private readonly env: Env,
  ) {
    this.blockRange = BigInt(env.INDEXER_BLOCK_RANGE);
  }

  async onApplicationBootstrap(): Promise<void> {
    if (!this.env.INDEXER_ENABLED) {
      this.logger.log('Indexer is disabled');
      return;
    }

    this.state = 'starting';
    this.logger.log(
      `Indexer starting: chain ${this.env.INDEXER_CHAIN_ID}, ` +
        `contract ${this.env.INDEXER_STAKING_ADDRESS}, start block ${this.env.INDEXER_START_BLOCK}, ` +
        `range ${this.env.INDEXER_BLOCK_RANGE}, confirmations ${this.env.INDEXER_CONFIRMATIONS}, ` +
        `poll ${this.env.INDEXER_POLL_INTERVAL_MS} ms`,
    );

    try {
      await this.verifyChain();
    } catch (error) {
      // A wrong chain stops the application. An unreachable RPC is retried by the loop.
      if (error instanceof WrongChainError) throw error;
      this.logger.warn(`RPC check failed, will retry. ${describeError(error)}`);
    }

    this.loop = this.run();
  }

  /** Waits for the current batch before the database connection closes. */
  async onModuleDestroy(): Promise<void> {
    this.abort.abort();
    if (!this.loop) return;
    await this.loop;
    this.logger.log('Indexer stopped');
  }

  status() {
    const lag =
      this.headBlock !== null && this.lastProcessedBlock !== null
        ? this.headBlock - this.lastProcessedBlock
        : null;

    return {
      state: this.state,
      chainId: this.env.INDEXER_CHAIN_ID,
      contractAddress: this.env.INDEXER_STAKING_ADDRESS.toLowerCase(),
      confirmations: this.env.INDEXER_CONFIRMATIONS,
      headBlock: this.headBlock?.toString() ?? null,
      lastProcessedBlock: this.lastProcessedBlock?.toString() ?? null,
      lastFinalizedBlock: this.lastFinalizedBlock?.toString() ?? null,
      lagBlocks: lag?.toString() ?? null,
      consecutiveFailures: this.failures,
      lastSuccessAt: this.lastSuccessAt?.toISOString() ?? null,
    };
  }

  private async verifyChain(): Promise<void> {
    if (this.chainVerified) return;

    const chainId = await this.chain.getChainId();
    if (chainId !== this.env.INDEXER_CHAIN_ID) {
      throw new WrongChainError(
        `The RPC serves chain ${chainId}, expected ${this.env.INDEXER_CHAIN_ID}`,
      );
    }
    this.chainVerified = true;
  }

  private async run(): Promise<void> {
    while (!this.abort.signal.aborted) {
      let delay = this.env.INDEXER_POLL_INTERVAL_MS;

      try {
        const caughtUp = await this.step();
        this.failures = 0;
        this.lastError = null;
        this.lastSuccessAt = new Date();
        this.state = caughtUp ? 'synced' : 'syncing';
        // The backfill continues without a pause.
        if (!caughtUp) delay = 0;
      } catch (error) {
        this.failures += 1;
        this.lastError = describeError(error);

        if (error instanceof FinalizedReorgError || error instanceof WrongChainError) {
          this.state = 'halted';
          this.logger.error(`Indexer halted. ${this.lastError}`);
          return;
        }

        this.state = 'error';
        // A smaller range helps when the provider limits the size of a log query.
        if (this.blockRange > 1n) this.blockRange /= 2n;
        delay = Math.min(delay * 2 ** (this.failures - 1), MAX_BACKOFF_MS);
        this.logger.warn(
          `Indexing failed after block ${this.lastProcessedBlock ?? 'none'} ` +
            `(attempt ${this.failures}), retry in ${delay} ms, range ${this.blockRange}. ` +
            this.lastError,
        );
      }

      // The abort rejects the wait. The loop condition then ends the loop.
      await sleep(delay, undefined, { signal: this.abort.signal }).catch(() => undefined);
    }
  }

  /** Processes at most one block range. Returns true when no confirmed block is left. */
  private async step(): Promise<boolean> {
    await this.verifyChain();
    // Every poll, also without a new block: pending swaps wait for their receipts.
    await this.swaps.reconcile();

    const head = await this.chain.getHeadNumber();
    this.headBlock = head;

    let checkpoint = await this.store.getCheckpoint();
    this.track(checkpoint);

    if (checkpoint) {
      // An RPC node that is behind is not a reorganization. Wait for it.
      if (head < checkpoint.blockNumber) return true;
      if (await this.reorg.rollbackIfReorganized(checkpoint)) return false;
      await this.reorg.finalize(checkpoint);
      checkpoint = await this.store.getCheckpoint();
      this.track(checkpoint);
    }

    const from = checkpoint ? checkpoint.blockNumber + 1n : BigInt(this.env.INDEXER_START_BLOCK);
    const target = head - BigInt(this.env.INDEXER_CONFIRMATIONS);
    if (from > target) return true;

    const last = from + this.blockRange - 1n;
    const to = last < target ? last : target;
    const batch = await this.fetcher.fetch(from, to);
    const rows = this.processor.toRows(batch);
    const swaps = await this.swaps.discover(from, to);
    const inserted = await this.store.saveBatch(rows, batch.endBlock, swaps);
    this.lastProcessedBlock = to;

    this.logger.log(
      `Processed blocks ${from}-${to}: ${rows.length} event(s), ${inserted} new, ` +
        `${swaps.length} swap(s). ` +
        `Head ${head}, ${target - to} confirmed block(s) left`,
    );

    const configured = BigInt(this.env.INDEXER_BLOCK_RANGE);
    const grown = this.blockRange * 2n;
    this.blockRange = grown < configured ? grown : configured;

    return to === target;
  }

  private track(checkpoint: { blockNumber: bigint; lastFinalizedBlock: bigint | null } | null) {
    this.lastProcessedBlock = checkpoint?.blockNumber ?? null;
    this.lastFinalizedBlock = checkpoint?.lastFinalizedBlock ?? null;
  }
}
