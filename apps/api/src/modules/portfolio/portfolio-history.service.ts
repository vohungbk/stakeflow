import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  ApiError,
  HistoryRange,
  PortfolioHistoryPoint,
  PortfolioHistoryQuery,
  PortfolioHistoryResponse,
  TrackWalletBody,
  TrackWalletResponse,
} from '@stakeflow/shared';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../database/prisma.service.js';
import { historyAssets } from './history-assets.js';
import { HistorySchedulerService } from './history-scheduler.service.js';

const HOUR = 3600;
const DAY = 24 * HOUR;

/** Window and bucket of each range. `ALL` picks its bucket from the stored coverage. */
const RANGES: Record<Exclude<HistoryRange, 'ALL'>, { window: number; resolution: number }> = {
  '1D': { window: DAY, resolution: HOUR },
  '1W': { window: 7 * DAY, resolution: HOUR },
  '1M': { window: 30 * DAY, resolution: 6 * HOUR },
  '1Y': { window: 365 * DAY, resolution: DAY },
};

const ALL_RESOLUTIONS = [HOUR, 6 * HOUR, DAY, 7 * DAY, 30 * DAY];
const MAX_POINTS = 400;

interface PointRow {
  takenAt: Date;
  totalValueUsd: string | null;
  staleValueUsd: string;
  completeness: PortfolioHistoryPoint['completeness'];
  freshness: PortfolioHistoryPoint['freshness'];
  assetCount: number;
  pricedCount: number;
  unpricedCount: number;
  oldestPriceUpdatedAt: Date | null;
  blockNumber: bigint;
}

@Injectable()
export class PortfolioHistoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scheduler: HistorySchedulerService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Idempotent. A wallet that is already tracked keeps its schedule. */
  async track({ wallet, chainId }: TrackWalletBody): Promise<TrackWalletResponse> {
    this.assertChain(chainId);
    if (!this.env.HISTORY_ENABLED) {
      throw new ServiceUnavailableException({
        code: 'TRACKING_UNAVAILABLE',
        message: 'History collection is turned off.',
      } satisfies ApiError);
    }

    const key = { chainId_walletAddress: { chainId, walletAddress: wallet } };
    let tracked = await this.prisma.trackedWallet.findUnique({ where: key });

    if (!tracked) {
      if ((await this.prisma.trackedWallet.count()) >= this.env.HISTORY_MAX_WALLETS) {
        throw new ServiceUnavailableException({
          code: 'TRACKING_LIMIT_REACHED',
          message: 'No more wallets can be tracked.',
        } satisfies ApiError);
      }
      // Two requests for one wallet end with one row.
      tracked = await this.prisma.trackedWallet.upsert({
        where: key,
        create: { chainId, walletAddress: wallet },
        update: {},
      });
      this.scheduler.wake();
    }

    return { data: { wallet, chainId, trackedSince: tracked.createdAt.toISOString() } };
  }

  /** Stored snapshots only. Nothing is filled in, averaged or priced again. */
  async history({
    wallet,
    chainId,
    range,
  }: PortfolioHistoryQuery): Promise<PortfolioHistoryResponse> {
    this.assertChain(chainId);
    const now = new Date();
    const where = { chainId, walletAddress: wallet };

    const [tracked, coverage] = await Promise.all([
      this.prisma.trackedWallet.findUnique({
        where: { chainId_walletAddress: where },
        select: { createdAt: true },
      }),
      this.prisma.portfolioSnapshot.aggregate({
        where,
        _count: true,
        _min: { takenAt: true },
        _max: { takenAt: true },
      }),
    ]);
    const first = coverage._min.takenAt;

    let from: Date | null;
    let resolution: number;
    if (range === 'ALL') {
      from = first;
      const span = first ? (now.getTime() - first.getTime()) / 1000 : 0;
      resolution =
        ALL_RESOLUTIONS.find((value) => span / value <= MAX_POINTS) ??
        ALL_RESOLUTIONS[ALL_RESOLUTIONS.length - 1]!;
    } else {
      from = new Date(now.getTime() - RANGES[range].window * 1000);
      resolution = RANGES[range].resolution;
    }
    // A bucket finer than the collection interval would show every step as a gap.
    resolution = Math.max(resolution, this.env.HISTORY_INTERVAL_SECONDS);

    const rows = from ? await this.read(chainId, wallet, from, resolution) : [];

    return {
      data: rows.map(toPoint),
      meta: {
        wallet,
        chainId,
        range,
        from: from?.toISOString() ?? null,
        to: now.toISOString(),
        resolutionSeconds: resolution,
        intervalSeconds: this.env.HISTORY_INTERVAL_SECONDS,
        collectionEnabled: this.env.HISTORY_ENABLED,
        trackedSince: tracked?.createdAt.toISOString() ?? null,
        snapshotCount: coverage._count,
        firstSnapshotAt: first?.toISOString() ?? null,
        lastSnapshotAt: coverage._max.takenAt?.toISOString() ?? null,
      },
    };
  }

  /**
   * The last snapshot of each bucket, oldest first. Buckets are aligned to the Unix epoch, so the
   * same data always gives the same points.
   */
  private read(chainId: number, wallet: string, from: Date, resolution: number) {
    return this.prisma.$queryRaw<PointRow[]>`
      SELECT DISTINCT ON (bucket)
        taken_at AS "takenAt",
        total_value_usd AS "totalValueUsd",
        stale_value_usd AS "staleValueUsd",
        completeness::text AS "completeness",
        freshness,
        asset_count AS "assetCount",
        priced_count AS "pricedCount",
        unpriced_count AS "unpricedCount",
        oldest_price_updated_at AS "oldestPriceUpdatedAt",
        block_number AS "blockNumber"
      FROM (
        SELECT *, floor(extract(epoch FROM taken_at) / ${resolution}::int) AS bucket
        FROM portfolio_snapshots
        WHERE chain_id = ${chainId} AND wallet_address = ${wallet} AND taken_at >= ${from}
      ) AS snapshots
      ORDER BY bucket, taken_at DESC`;
  }

  private assertChain(chainId: number): void {
    if (historyAssets(chainId).length > 0) return;

    throw new BadRequestException({
      code: 'UNSUPPORTED_CHAIN',
      message: 'This chain is not supported.',
      details: [{ field: 'chainId', message: 'This chain is not supported' }],
    } satisfies ApiError);
  }
}

function toPoint(row: PointRow): PortfolioHistoryPoint {
  const { takenAt, oldestPriceUpdatedAt, blockNumber, ...rest } = row;
  return {
    ...rest,
    timestamp: takenAt.toISOString(),
    oldestPriceUpdatedAt: oldestPriceUpdatedAt?.toISOString() ?? null,
    blockNumber: blockNumber.toString(),
  };
}
