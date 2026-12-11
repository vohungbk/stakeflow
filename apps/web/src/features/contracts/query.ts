'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

/** Marks every StakeFlow contract read, so they can be refreshed together. */
export const CONTRACT_SCOPE = 'stakeflow';

/** Reads are cached for this long. There is no polling. */
export const READ_STALE_TIME = 30_000;

/** Refetches all contract reads. Use it after a confirmed transaction or to retry. */
export function useRefreshContractReads() {
  const queryClient = useQueryClient();

  return useCallback(
    () =>
      queryClient.invalidateQueries({
        predicate: (query) =>
          (query.queryKey[1] as { scopeKey?: string } | undefined)?.scopeKey === CONTRACT_SCOPE,
      }),
    [queryClient],
  );
}
