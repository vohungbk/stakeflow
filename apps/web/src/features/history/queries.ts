'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiRequestError } from '@/lib/api';
import {
  fetchIndexerStatus,
  fetchTransaction,
  fetchTransactions,
  type TransactionListParams,
} from './api';

const STALE_TIME = 30_000;
/** Only while a listed transaction waits for its confirmation. */
const PENDING_POLL_MS = 15_000;

/** One retry, and only when it can help. */
function retry(failureCount: number, error: Error): boolean {
  if (failureCount >= 1 || !(error instanceof ApiRequestError)) return false;
  return error.failure === 'network' || (error.status ?? 0) >= 500;
}

/**
 * The wallet is part of the key and there is no placeholder data, so the rows of one wallet are
 * never shown for another one.
 */
export function useTransactionList(params: TransactionListParams) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: ({ signal }) => fetchTransactions(params, signal),
    staleTime: STALE_TIME,
    retry,
    refetchInterval: ({ state }) => (state.data?.summary?.pending ? PENDING_POLL_MS : false),
  });
}

export function useTransactionDetail(hash: string) {
  return useQuery({
    queryKey: ['transaction', hash],
    queryFn: ({ signal }) => fetchTransaction(hash, signal),
    staleTime: STALE_TIME,
    retry,
  });
}

/** Read when the page opens or on refresh. There is no polling. */
export function useIndexerStatus() {
  return useQuery({
    queryKey: ['indexer-status'],
    queryFn: ({ signal }) => fetchIndexerStatus(signal),
    staleTime: STALE_TIME,
    retry,
  });
}
