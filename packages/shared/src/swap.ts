import { isAddress, maxUint256 } from 'viem';
import { sepolia } from 'viem/chains';
import { z } from 'zod';

/** Swaps run on Sepolia only. */
export const SWAP_CHAIN_ID = sepolia.id;

/**
 * Uniswap API proxy approval flow (`x-permit2-disabled`). The only spender that is ever approved.
 * https://developers.uniswap.org/docs/trading/swapping-api/concepts/no-permit2-workflow
 */
export const SWAP_PROXY_ADDRESS = '0x0000000085E102724e78eCd2F45DC9cA239Affad';

/**
 * Universal Router 2.1.2 on Sepolia. A swap of the native asset needs no approval and may target it.
 * https://developers.uniswap.org/docs/trading/swapping-api/supported-chains
 */
export const SWAP_ROUTER_ADDRESS = '0x7E4f6c5e954Da5c61B3423D81E2277431Ac043f3';

/** The provider advises a new quote after 30 seconds. */
export const QUOTE_TTL_SECONDS = 30;

export const MAX_SLIPPAGE_PERCENT = 50;

/** A positive uint256 in base units, as a decimal string. */
const rawAmountSchema = z
  .string()
  // `abort`, because `BigInt` below throws on text that is not a whole number.
  .regex(/^[1-9]\d{0,77}$/, { error: 'Must be a positive whole number', abort: true })
  .refine((value) => BigInt(value) <= maxUint256, 'Too large');

/** A whole number of wei or base units, zero included. */
const uintSchema = z.string().regex(/^\d{1,78}$/);

const addressSchema = z
  .string()
  .refine((value) => isAddress(value), 'Invalid address or checksum')
  .transform((value) => value as `0x${string}`);

/** A registry asset identifier. An address that is not registered cannot be named. */
const assetIdSchema = z
  .string()
  .regex(/^\d+:(native|0x[0-9a-fA-F]{40})$/, 'Invalid asset identifier')
  .transform((value) => value.toLowerCase());

export const slippageSchema = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/)
  .refine((value) => Number(value) > 0 && Number(value) <= MAX_SLIPPAGE_PERCENT);

const pair = {
  chainId: z.literal(SWAP_CHAIN_ID),
  tokenIn: assetIdSchema,
  amount: rawAmountSchema,
  swapper: addressSchema,
};

export const swapQuoteRequestSchema = z
  .strictObject({ ...pair, tokenOut: assetIdSchema, slippage: slippageSchema })
  .refine((request) => request.tokenIn !== request.tokenOut, {
    path: ['tokenOut'],
    message: 'Must differ from tokenIn',
  });

export const swapApprovalRequestSchema = z.strictObject({ ...pair, tokenOut: assetIdSchema });

/** The reviewed parameters are sent again, so a quote cannot be used for anything else. */
export const swapTransactionRequestSchema = z.strictObject({
  ...pair,
  tokenOut: assetIdSchema,
  slippage: slippageSchema,
  quoteId: z.uuid(),
});

export const swapQuoteSchema = z.object({
  quoteId: z.uuid(),
  /** Seconds the quote may be executed, counted from when it arrived. */
  ttlSeconds: z.number().int().positive(),
  amountIn: uintSchema,
  /** Estimated output in base units of the output token. */
  amountOut: uintSchema,
  /** Null when the provider does not state it. */
  minimumAmountOut: uintSchema.nullable(),
  /** Percent. Null when the provider does not state it. */
  priceImpact: z.number().nullable(),
  /** Estimated network fee in wei. */
  gasFee: uintSchema.nullable(),
  gasFeeUsd: z.string().nullable(),
  route: z.string().nullable(),
});

export const swapApprovalSchema = z.object({
  spender: addressSchema,
  /** The token needs its allowance set to zero before a new one. */
  resetRequired: z.boolean(),
});

export const swapTransactionSchema = z.object({
  chainId: z.literal(SWAP_CHAIN_ID),
  from: addressSchema,
  to: addressSchema,
  data: z
    .string()
    .regex(/^0x([0-9a-fA-F]{2})+$/)
    .transform((value) => value as `0x${string}`),
  value: uintSchema,
  gasLimit: uintSchema.nullable(),
  maxFeePerGas: uintSchema.nullable(),
  maxPriorityFeePerGas: uintSchema.nullable(),
});

/** Whether `to` is a documented target for a swap with this input. */
export function isSwapTarget(to: string, nativeInput: boolean): boolean {
  const target = to.toLowerCase();
  if (target === SWAP_PROXY_ADDRESS.toLowerCase()) return true;
  return nativeInput && target === SWAP_ROUTER_ADDRESS.toLowerCase();
}

export type SwapQuoteRequest = z.output<typeof swapQuoteRequestSchema>;
export type SwapApprovalRequest = z.output<typeof swapApprovalRequestSchema>;
export type SwapTransactionRequest = z.output<typeof swapTransactionRequestSchema>;
export type SwapQuote = z.infer<typeof swapQuoteSchema>;
export type SwapApproval = z.infer<typeof swapApprovalSchema>;
export type SwapTransaction = z.infer<typeof swapTransactionSchema>;
