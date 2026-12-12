'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '@/lib/api';
import { fetchPortfolioHistory, trackWallet, type HistoryParams } from './api';

const STALE_TIME = 60_000;
/** Snapshots are hourly by default, so a slow refresh is enough. */
const REFRESH_MS = 300_000;
/** While the first snapshot of a new wallet is taken. */
const FIRST_SNAPSHOT_POLL_MS = 5_000;
const FIRST_SNAPSHOT_WAIT_MS = 120_000;

function retry(failureCount: number, error: Error): boolean {
  if (failureCount >= 1 || !(error instanceof ApiRequestError)) return false;
  return error.failure === 'network' || (error.status ?? 0) >= 500;
}

/**
 * Stored history of one wallet, chain and range. All three are in the query key and there is no
 * placeholder data, so an answer for another selection is never shown.
 */
export function usePortfolioHistory(params: HistoryParams) {
  return useQuery({
    queryKey: ['portfolio-history', params.wallet, params.chainId, params.range],
    queryFn: ({ signal }) => fetchPortfolioHistory(params, signal),
    staleTime: STALE_TIME,
    retry,
    refetchInterval: (query) => {
      const meta = query.state.data?.meta;
      if (!meta?.trackedSince) return false;
      const waiting =
        meta.snapshotCount === 0 &&
        Date.now() - Date.parse(meta.trackedSince) < FIRST_SNAPSHOT_WAIT_MS;
      return waiting ? FIRST_SNAPSHOT_POLL_MS : REFRESH_MS;
    },
  });
}

export function useTrackWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: trackWallet,
    onSuccess: (_, { wallet, chainId }) =>
      queryClient.invalidateQueries({ queryKey: ['portfolio-history', wallet, chainId] }),
  });
}
