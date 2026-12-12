import { Injectable } from '@nestjs/common';
import {
  nativeAssetResult,
  tokenAssetResult,
  valuePortfolio,
  type PortfolioAssetResult,
  type PortfolioValuation,
} from '@stakeflow/shared';
import { getAddress } from 'viem';
import { Prisma } from '../../generated/prisma/client.js';
import { ChainService } from '../chain/chain.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { MarketService } from '../market/market.service.js';
import { historyAssets } from './history-assets.js';

export interface CollectionRequest {
  chainId: number;
  /** Lowercase. */
  walletAddress: string;
  intervalStart: Date;
  /**
   * The last try of this interval. A listed asset without a price is then stored as unpriced
   * instead of being retried.
   */
  finalAttempt: boolean;
}

/** A failure that stores nothing. The message is safe to persist. */
export class CollectionError extends Error {
  override name = 'CollectionError';
}

/**
 * Takes one snapshot of one wallet: balances from the chain, prices from the market module and
 * the valuation of `@stakeflow/shared`, which the dashboard also uses.
 */
@Injectable()
export class HistoryCollectorService {
  private readonly verifiedChains = new Set<number>();

  constructor(
    private readonly chain: ChainService,
    private readonly market: MarketService,
    private readonly prisma: PrismaService,
  ) {}

  /** Returns false when the interval already has a snapshot. */
  async collect(request: CollectionRequest): Promise<boolean> {
    const { chainId, walletAddress } = request;
    const account = getAddress(walletAddress);
    await this.verifyChain(chainId);

    const block = await this.chain.getBlock(await this.chain.getHeadNumber());
    const takenAt = new Date();
    const items = await this.readBalances(chainId, account, block.number);

    // A balance that could not be read would look like a drop in value. Nothing is stored.
    const unread = items.filter((item) => item.status !== 'ready');
    if (unread.length > 0) {
      throw new CollectionError(
        `Balance not readable: ${unread.map((item) => item.definition.symbol).join(', ')}`,
      );
    }

    const { data: prices } = await this.market.getPrices({
      quote: 'USD',
      chainId,
      assets: items.map((item) => item.definition.id),
    });

    const valuation = valuePortfolio({
      walletAddress: account,
      chainId,
      items,
      prices: new Map(prices.map((price) => [price.assetId.toLowerCase(), price])),
      priceRequestFailed: false,
      now: takenAt.getTime(),
    });

    // A missing listing is permanent. Any other reason can be gone on the next try.
    const retryable = valuation.assets.filter(
      (asset) =>
        asset.status === 'unpriced' &&
        asset.reason !== 'no-market-listing' &&
        asset.rawBalance !== '0',
    );
    if (retryable.length > 0 && !request.finalAttempt) {
      throw new CollectionError(
        `Price not available: ${retryable.map((a) => `${a.symbol} (${a.reason})`).join(', ')}`,
      );
    }

    return this.save(request, valuation, takenAt, block.number);
  }

  private async readBalances(
    chainId: number,
    account: `0x${string}`,
    blockNumber: bigint,
  ): Promise<PortfolioAssetResult[]> {
    const definitions = historyAssets(chainId);
    const tokens = definitions.filter((asset) => !asset.isNative);

    const [native, reads] = await Promise.all([
      this.chain.getNativeBalance(account, blockNumber),
      this.chain.getTokenReads(
        tokens.map((asset) => asset.contractAddress as `0x${string}`),
        account,
        blockNumber,
      ),
    ]);

    return definitions.map((definition) =>
      definition.isNative
        ? nativeAssetResult(definition, account, native)
        : tokenAssetResult(definition, account, reads[tokens.indexOf(definition)] ?? []),
    );
  }

  /** One nested write, so a snapshot and its assets are stored together or not at all. */
  private async save(
    { chainId, walletAddress, intervalStart }: CollectionRequest,
    valuation: PortfolioValuation,
    takenAt: Date,
    blockNumber: bigint,
  ): Promise<boolean> {
    const priceTimes = valuation.assets.flatMap((asset) =>
      asset.valueUsd !== null && asset.priceUpdatedAt ? [Date.parse(asset.priceUpdatedAt)] : [],
    );

    try {
      await this.prisma.portfolioSnapshot.create({
        data: {
          chainId,
          walletAddress,
          intervalStart,
          takenAt,
          blockNumber,
          // Without any price the total is unknown. It is not zero.
          totalValueUsd: valuation.completeness === 'none' ? null : valuation.provisionalTotalUsd,
          staleValueUsd: valuation.staleValueUsd,
          completeness: valuation.completeness,
          freshness: valuation.freshness,
          assetCount: valuation.counts.assets,
          pricedCount: valuation.counts.priced,
          unpricedCount: valuation.counts.unpriced,
          oldestPriceUpdatedAt: priceTimes.length > 0 ? new Date(Math.min(...priceTimes)) : null,
          assets: {
            create: valuation.assets.map((asset) => ({
              assetId: asset.assetId,
              contractAddress: asset.contractAddress?.toLowerCase() ?? null,
              symbol: asset.symbol,
              decimals: asset.decimals,
              // Every balance was read, so none is null here.
              rawBalance: asset.rawBalance!,
              priceUsd: asset.priceUsd,
              valueUsd: asset.valueUsd,
              status: asset.status,
              reason: asset.reason,
              priceUpdatedAt: asset.priceUpdatedAt,
            })),
          },
        },
      });
      return true;
    } catch (error) {
      // Another run stored this interval first.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return false;
      }
      throw error;
    }
  }

  private async verifyChain(chainId: number): Promise<void> {
    if (this.verifiedChains.has(chainId)) return;

    const served = await this.chain.getChainId();
    if (served !== chainId) {
      throw new CollectionError(`The RPC serves chain ${served}, expected ${chainId}`);
    }
    this.verifiedChains.add(chainId);
  }
}
