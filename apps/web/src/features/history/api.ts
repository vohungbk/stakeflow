import {
  indexerStatusSchema,
  transactionDetailResponseSchema,
  transactionListResponseSchema,
  type TransactionStatus,
  type TransactionType,
} from '@stakeflow/shared';
import { apiGet } from '@/lib/api';

export interface TransactionListParams {
  /** Lower case. */
  wallet: string;
  page: number;
  limit: number;
  type?: TransactionType;
  status?: TransactionStatus;
}

export function fetchTransactions(
  { wallet, page, limit, type, status }: TransactionListParams,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ wallet, page: String(page), limit: String(limit) });
  if (type) query.set('type', type);
  if (status) query.set('status', status);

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
