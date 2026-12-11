import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import deployment from '@stakeflow/contracts/deployments/11155111.json' with { type: 'json' };
import {
  createSupportedAssetRegistry,
  type ApiError,
  type MarketPrice,
  type MarketPriceReason,
  type MarketPricesQuery,
  type MarketPricesResponse,
  type SupportedAsset,
} from '@stakeflow/shared';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { CoinGeckoClient, ProviderError, type ProviderErrorKind } from './coingecko.client.js';
import { getMapping, validateMappings } from './market-mapping.js';
import { PRICE_CACHE, type CachedPrice, type PriceCache } from './price-cache.js';

const ATTRIBUTION = { text: 'Price data by CoinGecko', url: 'https://www.coingecko.com' } as const;

type Fetched = Map<string, CachedPrice>;

/**
 * Prices for registered assets only. A request names registry assets, never provider IDs or
 * addresses. One asset without a price never fails the request.
 */
@Injectable()
export class MarketService {
  private readonly registry: readonly SupportedAsset[];
  /** One provider call per coin ID at a time. Requests that miss together share it. */
  private readonly inFlight = new Map<string, Promise<Fetched>>();
  /** No provider call before this time, after a rate limit answer. */
  private blockedUntil = 0;

  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(PRICE_CACHE) private readonly cache: PriceCache,
    private readonly provider: CoinGeckoClient,
  ) {
    this.registry = createSupportedAssetRegistry({
      stakingToken: deployment.contracts.stakingToken.address,
      rewardToken: deployment.contracts.rewardToken.address,
    });
    validateMappings(this.registry);
  }

  async getPrices(query: MarketPricesQuery): Promise<MarketPricesResponse> {
    const assets = this.resolveAssets(query);
    const quote = query.quote;
    const now = Date.now();

    const ids = [
      ...new Set(
        assets.flatMap((asset) => {
          const mapping = getMapping(asset.id);
          return mapping ? [mapping.providerAssetId] : [];
        }),
      ),
    ];
    const outcome = await this.load(ids, quote, now);

    const data = assets.map((asset): MarketPrice => {
      const base = {
        assetId: asset.id,
        chainId: asset.chainId,
        contractAddress: asset.contractAddress,
        isNative: asset.isNative,
        symbol: asset.symbol,
        quote,
      };
      const mapping = getMapping(asset.id);
      if (!mapping) {
        return {
          ...base,
          price: null,
          status: 'unavailable',
          freshness: null,
          reason: 'no-market-listing',
          provider: null,
          providerAssetId: null,
          updatedAt: null,
          retrievedAt: null,
        };
      }

      const result = outcome.get(mapping.providerAssetId);
      const provider = { provider: mapping.provider, providerAssetId: mapping.providerAssetId };
      if (!result?.price) {
        return {
          ...base,
          ...provider,
          price: null,
          status: 'error',
          freshness: null,
          reason: result?.reason ?? 'provider-error',
          updatedAt: null,
          retrievedAt: null,
        };
      }

      const stale = now - result.price.updatedAt > this.env.MARKET_STALE_AFTER_SECONDS * 1000;
      return {
        ...base,
        ...provider,
        price: result.price.price,
        status: stale ? 'stale' : 'available',
        freshness: stale ? 'stale' : 'fresh',
        reason: result.reason ?? null,
        updatedAt: new Date(result.price.updatedAt).toISOString(),
        retrievedAt: new Date(result.price.retrievedAt).toISOString(),
      };
    });

    return {
      data,
      meta: { quote, attribution: ATTRIBUTION, generatedAt: new Date(now).toISOString() },
    };
  }

  /** Registered, enabled assets that match the query, in display order. */
  private resolveAssets(query: MarketPricesQuery): SupportedAsset[] {
    const enabled = this.registry.filter((asset) => asset.enabled);
    const bad = (field: string, message: string) =>
      new BadRequestException({
        code: 'UNSUPPORTED_ASSET',
        message: 'The request names an asset or chain that is not supported.',
        details: [{ field, message }],
      } satisfies ApiError);

    if (query.chainId !== undefined && !enabled.some((asset) => asset.chainId === query.chainId)) {
      throw bad('chainId', 'This chain is not supported');
    }

    let assets = enabled.filter(
      (asset) => query.chainId === undefined || asset.chainId === query.chainId,
    );

    if (query.assets) {
      const byId = new Map(assets.map((asset) => [asset.id.toLowerCase(), asset]));
      const picked: SupportedAsset[] = [];
      for (const id of query.assets) {
        const asset = byId.get(id);
        if (!asset) throw bad('assets', `${id} is not a supported asset`);
        picked.push(asset);
      }
      assets = picked;
    }

    return assets.sort((a, b) => a.chainId - b.chainId || a.order - b.order);
  }

  /** Fresh cache first. Missing or expired IDs are read from the provider in one batch. */
  private async load(
    ids: readonly string[],
    quote: string,
    now: number,
  ): Promise<Map<string, { price?: CachedPrice; reason?: MarketPriceReason }>> {
    const result = new Map<string, { price?: CachedPrice; reason?: MarketPriceReason }>();
    const ttl = this.env.MARKET_CACHE_TTL_SECONDS * 1000;
    const waiting: Promise<void>[] = [];
    const toFetch: string[] = [];

    for (const id of ids) {
      const cached = this.cache.get(cacheKey(id, quote));
      if (cached && now - cached.retrievedAt < ttl) {
        result.set(id, { price: cached });
        continue;
      }

      const pending = this.inFlight.get(flightKey(id, quote));
      if (pending) waiting.push(this.settle(id, quote, pending, result));
      else toFetch.push(id);
    }

    if (toFetch.length > 0) {
      const batch = this.refresh(toFetch, quote);
      for (const id of toFetch) {
        this.inFlight.set(flightKey(id, quote), batch);
        waiting.push(this.settle(id, quote, batch, result));
      }
      void batch
        .catch(() => undefined)
        .finally(() => toFetch.forEach((id) => this.inFlight.delete(flightKey(id, quote))));
    }

    await Promise.all(waiting);
    return result;
  }

  private async settle(
    id: string,
    quote: string,
    batch: Promise<Fetched>,
    result: Map<string, { price?: CachedPrice; reason?: MarketPriceReason }>,
  ): Promise<void> {
    try {
      const fetched = await batch;
      const price = fetched.get(id);
      // A listed asset the provider did not answer for is an invalid answer.
      result.set(
        id,
        price ? { price } : fallback(this.cache.get(cacheKey(id, quote)), 'invalid-response'),
      );
    } catch (error) {
      const kind: ProviderErrorKind =
        error instanceof ProviderError ? error.kind : 'provider-error';
      result.set(id, fallback(this.cache.get(cacheKey(id, quote)), kind));
    }
  }

  /** One provider call for many IDs. Stores each valid price with its provider timestamp. */
  private async refresh(ids: readonly string[], quote: string): Promise<Fetched> {
    if (Date.now() < this.blockedUntil) throw new ProviderError('rate-limited');

    try {
      const prices = await this.provider.fetchPrices(ids, quote);
      const retrievedAt = Date.now();
      const fetched: Fetched = new Map();

      for (const [id, { price, updatedAt }] of prices) {
        const entry = { price, updatedAt, retrievedAt };
        this.cache.set(cacheKey(id, quote), entry);
        fetched.set(id, entry);
      }
      return fetched;
    } catch (error) {
      if (error instanceof ProviderError && error.kind === 'rate-limited') {
        this.blockedUntil = Date.now() + (error.retryAfterMs ?? 60_000);
      }
      throw error;
    }
  }
}

/** After a failed refresh, an older cached price is better than none. It says why it is old. */
function fallback(
  cached: CachedPrice | undefined,
  kind: ProviderErrorKind,
): { price?: CachedPrice; reason: MarketPriceReason } {
  return cached ? { price: cached, reason: kind } : { reason: kind };
}

const cacheKey = (id: string, quote: string) => `coingecko:${id}:${quote}`;
const flightKey = cacheKey;
