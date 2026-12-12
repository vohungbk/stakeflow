import {
  indexerStatusSchema,
  transactionDetailResponseSchema,
  transactionListResponseSchema,
  type TransactionCategory,
  type TransactionStatusFilter,
  type TransactionType,
} from '@stakeflow/shared';
import { apiGet } from '@/lib/api';

export interface TransactionListParams {
  /** Lower case. */
  wallet: string;
  page: number;
  limit: number;
  type?: TransactionType;
  status?: TransactionStatusFilter;
  /** Staking only when unset. */
  category?: TransactionCategory;
  search?: string;
  /** ISO 8601. */
  since?: string;
}

export function fetchTransactions(
  { wallet, page, limit, type, status, category, search, since }: TransactionListParams,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ wallet, page: String(page), limit: String(limit) });
  if (type) query.set('type', type);
  if (status) query.set('status', status);
  if (category) query.set('category', category);
  if (search) query.set('search', search);
  if (since) query.set('since', since);

  return apiGet(`/api/v1/transactions?${query}`, transactionListResponseSchema, signal);
}

export async function fetchTransaction(hash: string, signal?: AbortSignal) {
  const path = `/api/v1/transactions/${encodeURIComponent(hash)}`;
  const response = await apiGet(path, transactionDetailResponseSchema, signal);
  return response.data;
}

export function fetchIndexerStatus(signal?: AbortSignal) {
  return apiGet('/health/indexer', indexerStatusSchema, signal);
}
