import { transactionDetailResponseSchema, type SwapRegistration } from '@stakeflow/shared';
import { ApiRequestError, apiPost } from '@/lib/api';

const RETRY_DELAYS_MS = [2000, 5000, 10_000, 20_000, 30_000];

/**
 * Tells the history API about a swap the wallet submitted, so it is listed while pending and also
 * if it reverts. Returns false when it could not be registered. The swap is not affected, and the
 * indexer still finds a successful one.
 */
export async function registerSwap(registration: SwapRegistration): Promise<boolean> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await apiPost('/api/v1/transactions/swaps', registration, transactionDetailResponseSchema);
      return true;
    } catch (error) {
      // The API rejected it for good.
      const final = error instanceof ApiRequestError && [400, 422].includes(error.status ?? 0);
      const delay = RETRY_DELAYS_MS[attempt];
      if (final || delay === undefined) return false;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
