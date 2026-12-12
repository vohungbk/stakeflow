import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';
import type { TrackedWallet } from '../../generated/prisma/client.js';
import { ENV } from '../config/config.module.js';
import { SEPOLIA_CHAIN_ID, type Env } from '../config/env.js';
import { PrismaService } from '../database/prisma.service.js';
import { describeError } from '../indexer/describe-error.js';
import { HistoryCollectorService } from './history-collector.service.js';

const TICK_MS = 30_000;
const BATCH_SIZE = 20;
const MAX_ATTEMPTS = 3;
const FIRST_RETRY_MS = 30_000;

/**
 * Collects the tracked wallets that are due. One instance only. Due times are stored, so a
 * restart continues where it stopped. A missed interval stays empty.
 */
@Injectable()
export class HistorySchedulerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(HistorySchedulerService.name);
  private readonly abort = new AbortController();
  /** Aborted to end the current wait early. */
  private nap = new AbortController();
  private woken = false;
  private loop: Promise<void> | undefined;

  constructor(
    private readonly collector: HistoryCollectorService,
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.env.HISTORY_ENABLED) {
      this.logger.log('History collection is disabled');
      return;
    }

    this.logger.log(`History collection every ${this.env.HISTORY_INTERVAL_SECONDS} s`);
    this.loop = this.run();
  }

  /** Waits for the current snapshot before the database connection closes. */
  async onModuleDestroy(): Promise<void> {
    this.abort.abort();
    this.nap.abort();
    await this.loop;
  }

  /** Runs the next check now, for a wallet that was just registered. */
  wake(): void {
    this.woken = true;
    this.nap.abort();
  }

  private async run(): Promise<void> {
    while (!this.abort.signal.aborted) {
      this.woken = false;
      let more = false;

      try {
        more = await this.step();
      } catch (error) {
        this.logger.warn(`History run failed. ${describeError(error)}`);
      }

      if (more || this.woken || this.abort.signal.aborted) continue;
      this.nap = new AbortController();
      // The abort rejects the wait. The loop condition then decides what happens next.
      await sleep(TICK_MS, undefined, { signal: this.nap.signal }).catch(() => undefined);
    }
  }

  /** Handles at most one batch of due wallets. Returns true when more may be due. */
  private async step(): Promise<boolean> {
    const due = await this.prisma.trackedWallet.findMany({
      where: { chainId: SEPOLIA_CHAIN_ID, nextAttemptAt: { lte: new Date() } },
      orderBy: { nextAttemptAt: 'asc' },
      take: BATCH_SIZE,
    });

    for (const wallet of due) {
      if (this.abort.signal.aborted) return false;
      await this.process(wallet);
    }
    return due.length === BATCH_SIZE;
  }

  private async process(wallet: TrackedWallet): Promise<void> {
    const { chainId, walletAddress } = wallet;
    const key = { chainId_walletAddress: { chainId, walletAddress } };
    const length = this.env.HISTORY_INTERVAL_SECONDS * 1000;
    const now = Date.now();
    const intervalStart = new Date(Math.floor(now / length) * length);
    const nextInterval = new Date(intervalStart.getTime() + length);

    const existing = await this.prisma.portfolioSnapshot.findUnique({
      where: { chainId_walletAddress_intervalStart: { chainId, walletAddress, intervalStart } },
      select: { id: true },
    });
    if (existing) {
      await this.prisma.trackedWallet.update({
        where: key,
        data: { nextAttemptAt: nextInterval },
      });
      return;
    }

    // Failures of an earlier interval do not count.
    const sameInterval = wallet.lastAttemptAt !== null && wallet.lastAttemptAt >= intervalStart;
    const attempt = (sameInterval ? wallet.failedAttempts : 0) + 1;

    try {
      const saved = await this.collector.collect({
        chainId,
        walletAddress,
        intervalStart,
        finalAttempt: attempt >= MAX_ATTEMPTS,
      });
      await this.prisma.trackedWallet.update({
        where: key,
        data: {
          failedAttempts: 0,
          lastError: null,
          lastAttemptAt: new Date(now),
          lastSuccessAt: new Date(),
          nextAttemptAt: nextInterval,
        },
      });
      if (saved) this.logger.log(`Snapshot stored for ${walletAddress}`);
    } catch (error) {
      const message = describeError(error);
      // 30 s, then 60 s. After the last try the wallet waits for the next interval.
      const retryAt = now + FIRST_RETRY_MS * 2 ** (attempt - 1);
      const retry = attempt < MAX_ATTEMPTS && retryAt < nextInterval.getTime();

      this.logger.warn(
        `Snapshot failed for ${walletAddress} (attempt ${attempt}), ` +
          `${retry ? 'will retry' : 'next interval'}. ${message}`,
      );
      await this.prisma.trackedWallet.update({
        where: key,
        data: {
          failedAttempts: attempt,
          lastError: message,
          lastAttemptAt: new Date(now),
          nextAttemptAt: retry ? new Date(retryAt) : nextInterval,
        },
      });
    }
  }
}
