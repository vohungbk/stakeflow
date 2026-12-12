import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import deployment from '@stakeflow/contracts/deployments/11155111.json' with { type: 'json' };
import {
  createSupportedAssetRegistry,
  isSwapTarget,
  QUOTE_TTL_SECONDS,
  SWAP_PROXY_ADDRESS,
  type ApiError,
  type ApiErrorCode,
  type SupportedAsset,
  type SwapApproval,
  type SwapApprovalRequest,
  type SwapQuote,
  type SwapQuoteRequest,
  type SwapTransaction,
  type SwapTransactionRequest,
} from '@stakeflow/shared';
import { decodeFunctionData, erc20Abi, zeroAddress } from 'viem';
import { QuoteStore } from './quote-store.js';
import { UniswapClient, UniswapError, type UniswapErrorKind } from './uniswap.client.js';

/** Lifetime of the returned calldata. */
const DEADLINE_SECONDS = 600;

const PROVIDER_FAILURES: Record<UniswapErrorKind, [HttpStatus, ApiErrorCode, string]> = {
  'not-configured': [HttpStatus.SERVICE_UNAVAILABLE, 'SWAP_UNAVAILABLE', 'Swaps are not set up.'],
  'no-route': [HttpStatus.NOT_FOUND, 'NO_ROUTE', 'No liquidity route for this pair and amount.'],
  'amount-too-low': [HttpStatus.UNPROCESSABLE_ENTITY, 'AMOUNT_TOO_LOW', 'The amount is too low.'],
  'insufficient-balance': [
    HttpStatus.UNPROCESSABLE_ENTITY,
    'INSUFFICIENT_BALANCE',
    'The wallet balance is too low.',
  ],
  'rate-limited': [HttpStatus.TOO_MANY_REQUESTS, 'RATE_LIMITED', 'Too many requests.'],
  rejected: [
    HttpStatus.UNPROCESSABLE_ENTITY,
    'SIMULATION_FAILED',
    'The provider rejected the request.',
  ],
  'provider-error': [HttpStatus.BAD_GATEWAY, 'PROVIDER_ERROR', 'The swap provider failed.'],
};

/** Read only. It builds unsigned transactions and never signs or sends one. */
@Injectable()
export class SwapService {
  private readonly logger = new Logger(SwapService.name);
  private readonly assets = createSupportedAssetRegistry({
    stakingToken: deployment.contracts.stakingToken.address,
    rewardToken: deployment.contracts.rewardToken.address,
  });

  constructor(
    private readonly uniswap: UniswapClient,
    private readonly store: QuoteStore,
  ) {}

  async quote(request: SwapQuoteRequest): Promise<SwapQuote> {
    const tokenIn = this.token(request.tokenIn);
    const tokenOut = this.token(request.tokenOut);

    const response = await this.provider(
      this.uniswap.quote({
        type: 'EXACT_INPUT',
        amount: request.amount,
        tokenInChainId: request.chainId,
        tokenOutChainId: request.chainId,
        tokenIn,
        tokenOut,
        swapper: request.swapper,
        slippageTolerance: Number(request.slippage),
        routingPreference: 'BEST_PRICE',
        protocols: ['V2', 'V3', 'V4'],
      }),
    );

    const { quote } = response;
    const matches =
      response.routing === 'CLASSIC' &&
      !response.permitData &&
      quote.chainId === request.chainId &&
      same(quote.swapper, request.swapper) &&
      same(quote.input.token, tokenIn) &&
      quote.input.amount === request.amount &&
      same(quote.output.token, tokenOut) &&
      (!quote.output.recipient || same(quote.output.recipient, request.swapper));
    if (!matches) throw this.invalid('quote');

    const own = quote.aggregatedOutputs?.find(
      (output) => output.recipient && same(output.recipient, request.swapper),
    );

    return {
      quoteId: this.store.save(request, response.raw),
      ttlSeconds: QUOTE_TTL_SECONDS,
      amountIn: quote.input.amount,
      amountOut: quote.output.amount,
      minimumAmountOut: quote.output.minimumAmount ?? own?.minAmount ?? null,
      priceImpact: quote.priceImpact ?? null,
      gasFee: quote.gasFee ?? null,
      gasFeeUsd: quote.gasFeeUSD ?? null,
      route: quote.routeString ?? null,
    };
  }

  /**
   * The spender of the provider approval flow, checked against the documented proxy. The web app
   * reads the allowance on-chain and approves the exact amount itself.
   */
  async approval(request: SwapApprovalRequest): Promise<SwapApproval> {
    const tokenIn = this.token(request.tokenIn);
    if (tokenIn === zeroAddress) throw this.badAsset('The native asset needs no approval.');

    const { approval, cancel } = await this.provider(
      this.uniswap.checkApproval({
        walletAddress: request.swapper,
        token: tokenIn,
        amount: request.amount,
        chainId: request.chainId,
        tokenOut: this.token(request.tokenOut),
        tokenOutChainId: request.chainId,
      }),
    );

    for (const transaction of [approval, cancel]) {
      if (!transaction) continue;
      const call = decodeApproval(transaction.data);
      const expected =
        transaction.chainId === request.chainId &&
        same(transaction.to, tokenIn) &&
        call !== undefined &&
        same(call.spender, SWAP_PROXY_ADDRESS);
      if (!expected) throw this.invalid('approval');
    }

    return { spender: SWAP_PROXY_ADDRESS, resetRequired: Boolean(cancel) };
  }

  async transaction(request: SwapTransactionRequest): Promise<SwapTransaction> {
    const stored = this.store.find(request.quoteId);
    if (!stored) {
      throw failure(HttpStatus.CONFLICT, 'QUOTE_EXPIRED', 'The quote expired. Get a new one.');
    }

    const quoted = stored.request;
    const unchanged =
      quoted.chainId === request.chainId &&
      quoted.tokenIn === request.tokenIn &&
      quoted.tokenOut === request.tokenOut &&
      quoted.amount === request.amount &&
      quoted.slippage === request.slippage &&
      same(quoted.swapper, request.swapper);
    if (!unchanged) {
      throw failure(HttpStatus.CONFLICT, 'QUOTE_MISMATCH', 'The quote is for another swap.');
    }

    const swap = await this.provider(
      this.uniswap.swap({
        quote: stored.quote,
        simulateTransaction: true,
        deadline: Math.floor(Date.now() / 1000) + DEADLINE_SECONDS,
      }),
    );

    const nativeInput = this.token(request.tokenIn) === zeroAddress;
    const value = BigInt(swap.value);
    const valid =
      swap.chainId === request.chainId &&
      same(swap.from, request.swapper) &&
      isSwapTarget(swap.to, nativeInput) &&
      value === (nativeInput ? BigInt(request.amount) : 0n);
    if (!valid) throw this.invalid('swap');

    return {
      chainId: request.chainId,
      from: request.swapper,
      to: swap.to as `0x${string}`,
      data: swap.data as `0x${string}`,
      value: value.toString(),
      gasLimit: swap.gasLimit ?? null,
      maxFeePerGas: swap.maxFeePerGas ?? null,
      maxPriorityFeePerGas: swap.maxPriorityFeePerGas ?? null,
    };
  }

  /** The provider address of a registry asset. The native asset is the zero address. */
  private token(assetId: string): `0x${string}` {
    const asset: SupportedAsset | undefined = this.assets.find(
      (entry) => entry.id === assetId && entry.enabled,
    );
    if (!asset) throw this.badAsset('The asset is not supported.');
    return asset.contractAddress ?? zeroAddress;
  }

  private badAsset(message: string): HttpException {
    return failure(HttpStatus.BAD_REQUEST, 'UNSUPPORTED_ASSET', message);
  }

  private invalid(step: string): HttpException {
    this.logger.error(`The provider ${step} does not match the request`);
    return failure(HttpStatus.BAD_GATEWAY, 'PROVIDER_ERROR', 'The swap provider failed.');
  }

  private async provider<T>(call: Promise<T>): Promise<T> {
    try {
      return await call;
    } catch (error) {
      if (!(error instanceof UniswapError)) throw error;
      throw failure(...PROVIDER_FAILURES[error.kind]);
    }
  }
}

function failure(status: HttpStatus, code: ApiErrorCode, message: string): HttpException {
  return new HttpException({ code, message } satisfies ApiError, status);
}

function same(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

function decodeApproval(data: string): { spender: string } | undefined {
  try {
    const call = decodeFunctionData({ abi: erc20Abi, data: data as `0x${string}` });
    return call.functionName === 'approve' ? { spender: call.args[0] } : undefined;
  } catch {
    return undefined;
  }
}
