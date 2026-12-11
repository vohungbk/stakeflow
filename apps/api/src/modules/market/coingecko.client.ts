import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';

export type ProviderErrorKind = 'rate-limited' | 'timeout' | 'provider-error' | 'invalid-response';

/** A provider failure in application terms. The provider response is not passed on. */
export class ProviderError extends Error {
  constructor(
    readonly kind: ProviderErrorKind,
    /** Only for `rate-limited`: how long to wait, in milliseconds. */
    readonly retryAfterMs?: number,
  ) {
    super(`Market data provider failed: ${kind}`);
    this.name = 'ProviderError';
  }
}

export interface ProviderPrice {
  /** Decimal string, greater than zero. */
  price: string;
  /** Provider update time, epoch milliseconds. */
  updatedAt: number;
}

const MAX_BODY_BYTES = 256 * 1024;
const DEFAULT_RETRY_AFTER_MS = 60_000;
const MAX_RETRY_AFTER_MS = 3_600_000;

/** The `simple/price` response. Anything else is rejected. */
const responseSchema = z.record(z.string(), z.record(z.string(), z.unknown()));

/**
 * The only place that knows CoinGecko. `GET /simple/price` takes many coin IDs in one request.
 * It works without a key at a low rate limit. A key is sent in a header and never logged.
 */
@Injectable()
export class CoinGeckoClient {
  private readonly logger = new Logger(CoinGeckoClient.name);

  constructor(@Inject(ENV) private readonly env: Env) {}

  /** Returns the valid prices. A requested ID that is missing or invalid is left out. */
  async fetchPrices(
    providerAssetIds: readonly string[],
    quote: string,
  ): Promise<Map<string, ProviderPrice>> {
    const currency = quote.toLowerCase();
    const url = new URL(`${this.env.MARKET_API_BASE_URL}/simple/price`);
    url.searchParams.set('ids', providerAssetIds.join(','));
    url.searchParams.set('vs_currencies', currency);
    url.searchParams.set('include_last_updated_at', 'true');
    url.searchParams.set('precision', 'full');

    const response = await this.request(url);
    if (response.status === 429) {
      throw new ProviderError('rate-limited', parseRetryAfter(response.headers.get('retry-after')));
    }
    if (!response.ok) {
      this.logger.warn(`Provider answered HTTP ${response.status}`);
      throw new ProviderError('provider-error');
    }

    const body = await this.readJson(response);
    const parsed = responseSchema.safeParse(body);
    if (!parsed.success) throw new ProviderError('invalid-response');

    const prices = new Map<string, ProviderPrice>();
    for (const id of providerAssetIds) {
      const entry = parsed.data[id];
      const price = entry ? toDecimal(entry[currency]) : undefined;
      const updated = entry?.last_updated_at;

      if (price && typeof updated === 'number' && Number.isSafeInteger(updated) && updated > 0) {
        prices.set(id, { price, updatedAt: updated * 1000 });
      }
    }
    return prices;
  }

  private async request(url: URL): Promise<Response> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (this.env.COINGECKO_API_KEY) {
      // Paid plans use another host and header than the free demo plan.
      const header = url.hostname.startsWith('pro-api.') ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key';
      headers[header] = this.env.COINGECKO_API_KEY;
    }

    try {
      return await fetch(url, {
        headers,
        // The host is configuration. A redirect to another host is not followed.
        redirect: 'error',
        signal: AbortSignal.timeout(this.env.MARKET_REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new ProviderError('timeout');
      }
      // The error is not logged with its URL. It is built from configuration only.
      this.logger.warn(`Provider request failed: ${error instanceof Error ? error.name : 'error'}`);
      throw new ProviderError('provider-error');
    }
  }

  private async readJson(response: Response): Promise<unknown> {
    try {
      const text = await response.text();
      if (text.length > MAX_BODY_BYTES) throw new Error('too large');
      return JSON.parse(text);
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new ProviderError('timeout');
      }
      throw new ProviderError('invalid-response');
    }
  }
}

function parseRetryAfter(value: string | null): number {
  const seconds = value !== null && /^\d+$/.test(value) ? Number(value) * 1000 : undefined;
  return Math.min(seconds ?? DEFAULT_RETRY_AFTER_MS, MAX_RETRY_AFTER_MS);
}

/** A finite number above zero as a plain decimal string. Anything else is undefined. */
export function toDecimal(value: unknown): string | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined;

  let text = String(value);
  if (/e/i.test(text)) text = value.toFixed(18);
  if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '');

  return /^\d+(\.\d+)?$/.test(text) && Number(text) > 0 ? text : undefined;
}
