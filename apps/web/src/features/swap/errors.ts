import type { ApiErrorCode } from '@stakeflow/shared';
import { ApiRequestError } from '@/lib/api';

const MESSAGES: Partial<Record<ApiErrorCode, string>> = {
  NO_ROUTE: 'No route: there is no liquidity for this pair and amount on Sepolia.',
  AMOUNT_TOO_LOW: 'The amount is too low to quote. Enter a larger amount.',
  INSUFFICIENT_BALANCE: 'Your balance is too low for this swap.',
  UNSUPPORTED_ASSET: 'This token is not supported for swaps.',
  UNSUPPORTED_CHAIN: 'Swaps are available on Sepolia only.',
  SWAP_UNAVAILABLE: 'Swaps are not set up on the server yet.',
  RATE_LIMITED: 'Too many requests. Wait a moment, then try again.',
  QUOTE_EXPIRED: 'The quote expired. Get a new quote.',
  QUOTE_MISMATCH: 'The swap changed after the quote. Get a new quote.',
  SIMULATION_FAILED: 'The swap could not be built. Get a new quote and check your balance.',
  PROVIDER_ERROR: 'The swap provider did not respond correctly. Try again.',
};

export function swapErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.failure === 'network') return 'The StakeFlow API cannot be reached. Try again.';
    const message = error.code ? MESSAGES[error.code] : undefined;
    if (message) return message;
  }
  return 'The swap service failed. Try again.';
}
