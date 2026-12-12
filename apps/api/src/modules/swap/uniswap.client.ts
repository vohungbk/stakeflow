import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';

const BASE_URL = 'https://trade-api.gateway.uniswap.org/v1';
/** Pinned, so the returned calldata keeps one target version across calls. */
const ROUTER_VERSION = '2.1.2';
const MAX_BODY_BYTES = 512 * 1024;

export type UniswapErrorKind =
  | 'not-configured'
  | 'no-route'
  | 'amount-too-low'
  | 'insufficient-balance'
  | 'rate-limited'
  | 'rejected'
  | 'provider-error';

/** A provider failure in application terms. The provider response is not passed on. */
export class UniswapError extends Error {
  constructor(readonly kind: UniswapErrorKind) {
    super(`Swap provider failed: ${kind}`);
    this.name = 'UniswapError';
  }
}

const uint = z.string().regex(/^\d+$/);
const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
const hexData = z.string().regex(/^0x([0-9a-fA-F]{2})+$/);

const quoteResponseSchema = z.object({
  routing: z.string(),
  permitData: z.unknown().optional(),
  // Loose, because the whole quote is returned to the provider for `/swap`.
  quote: z.looseObject({
    chainId: z.number(),
    swapper: address,
    input: z.looseObject({ token: address, amount: uint }),
    output: z.looseObject({
      token: address,
      amount: uint,
      recipient: address.optional(),
      minimumAmount: uint.optional(),
    }),
    aggregatedOutputs: z
      .array(z.looseObject({ recipient: address.optional(), minAmount: uint.optional() }))
      .optional(),
    priceImpact: z.number().optional(),
    gasFee: uint.optional(),
    gasFeeUSD: z.string().optional(),
    routeString: z.string().max(2000).optional(),
  }),
});

const transactionSchema = z.object({
  to: address,
  from: address,
  data: hexData,
  // The provider may answer in decimal or hex.
  value: z.string().regex(/^(\d+|0x[0-9a-fA-F]+)$/),
  chainId: z.number(),
  gasLimit: uint.optional(),
  maxFeePerGas: uint.optional(),
  maxPriorityFeePerGas: uint.optional(),
});

const approvalResponseSchema = z.object({
  approval: z.object({ to: address, data: hexData, chainId: z.number() }).nullable(),
  cancel: z.object({ to: address, data: hexData, chainId: z.number() }).nullable().optional(),
});

const swapResponseSchema = z.object({ swap: transactionSchema });

const errorSchema = z.object({ errorCode: z.string() });

export type UniswapQuote = z.infer<typeof quoteResponseSchema>;
export type UniswapApproval = z.infer<typeof approvalResponseSchema>;
export type UniswapTransaction = z.infer<typeof transactionSchema>;

/**
 * The only place that knows the Uniswap API. Every call uses the proxy approval flow, so there is
 * no Permit2 signature. The key is sent in a header and never logged.
 */
@Injectable()
export class UniswapClient {
  private readonly logger = new Logger(UniswapClient.name);

  constructor(@Inject(ENV) private readonly env: Env) {}

  checkApproval(body: Record<string, unknown>): Promise<UniswapApproval> {
    return this.post('/check_approval', body, approvalResponseSchema);
  }

  /** `raw` is the quote exactly as received. `/swap` takes it unchanged. */
  async quote(body: Record<string, unknown>): Promise<UniswapQuote & { raw: unknown }> {
    let raw: unknown;
    const parsed = await this.post('/quote', body, quoteResponseSchema, (json) => {
      raw = (json as { quote?: unknown }).quote;
    });
    return { ...parsed, raw };
  }

  async swap(body: Record<string, unknown>): Promise<UniswapTransaction> {
    return (await this.post('/swap', body, swapResponseSchema)).swap;
  }

  private async post<T extends z.ZodType>(
    path: string,
    body: Record<string, unknown>,
    schema: T,
    onJson?: (json: unknown) => void,
  ): Promise<z.output<T>> {
    const key = this.env.UNISWAP_API_KEY;
    if (!key) throw new UniswapError('not-configured');

    let status: number;
    let json: unknown;
    try {
      const response = await fetch(`${BASE_URL}${path}`, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'x-api-key': key,
          'x-permit2-disabled': 'true',
          'x-universal-router-version': ROUTER_VERSION,
        },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(this.env.UNISWAP_REQUEST_TIMEOUT_MS),
      });
      status = response.status;
      const text = await response.text();
      if (text.length > MAX_BODY_BYTES) throw new Error('too large');
      json = JSON.parse(text);
    } catch (error) {
      this.logger.warn(`${path} failed: ${error instanceof Error ? error.name : 'error'}`);
      throw new UniswapError('provider-error');
    }

    if (status !== 200) throw this.failure(path, status, json);

    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      this.logger.warn(`${path} returned an unexpected body`);
      throw new UniswapError('provider-error');
    }
    onJson?.(json);
    return parsed.data;
  }

  private failure(path: string, status: number, json: unknown): UniswapError {
    const code = errorSchema.safeParse(json).data?.errorCode;
    this.logger.warn(`${path} answered HTTP ${status} ${code?.slice(0, 60) ?? ''}`);

    // A rejected key is a setup problem of this server.
    if (status === 401 || status === 403) return new UniswapError('not-configured');
    if (status === 429) return new UniswapError('rate-limited');
    if (code === 'QuoteAmountTooLowError') return new UniswapError('amount-too-low');
    if (code === 'InsufficientBalance' || code === 'TokenBalanceNotAvailable') {
      return new UniswapError('insufficient-balance');
    }
    if (status === 404) return new UniswapError('no-route');
    if (status === 400) return new UniswapError('rejected');
    return new UniswapError('provider-error');
  }
}
