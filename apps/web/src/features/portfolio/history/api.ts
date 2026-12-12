import {
  portfolioHistoryResponseSchema,
  trackWalletResponseSchema,
  type HistoryRange,
} from '@stakeflow/shared';
import { apiGet, apiPost } from '@/lib/api';

export interface HistoryParams {
  /** Lowercase. */
  wallet: string;
  chainId: number;
  range: HistoryRange;
}

export function fetchPortfolioHistory(
  { wallet, chainId, range }: HistoryParams,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ wallet, chainId: String(chainId), range });
  return apiGet(`/api/v1/portfolio/history?${query}`, portfolioHistoryResponseSchema, signal);
}

/** Asks the API to record this public address from now on. No signature is needed. */
export function trackWallet({ wallet, chainId }: Omit<HistoryParams, 'range'>) {
  return apiPost('/api/v1/portfolio/wallets', { wallet, chainId }, trackWalletResponseSchema);
}
