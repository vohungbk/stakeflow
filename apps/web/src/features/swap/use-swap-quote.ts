'use client';

import { useQuery } from '@tanstack/react-query';
import { swapQuoteSchema, SWAP_CHAIN_ID, type SwapQuote } from '@stakeflow/shared';
import { useEffect, useState } from 'react';
import { getAddress } from 'viem';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { apiPost } from '@/lib/api';
import { swapErrorMessage } from './errors';
import type { Slippage } from './slippage-control';
import type { SwapForm } from './use-swap-form';

const DEBOUNCE_MS = 400;

/** Exactly what was quoted. A transaction request sends it again. */
export interface QuoteParams {
  chainId: typeof SWAP_CHAIN_ID;
  tokenIn: string;
  tokenOut: string;
  amount: string;
  slippage: string;
  swapper: `0x${string}`;
}

export type SwapQuoteState = { refresh: () => void } & (
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      data: SwapQuote;
      params: QuoteParams;
      /** Too old to execute. */
      expired: boolean;
      /** Epoch milliseconds after which it must not be executed. */
      expiresAt: number;
    }
);

function useDebounced<T>(value: T): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

/**
 * One quote for the current form. The parameters are the query key, so an older response can never
 * replace a newer one, and a changed input never shows the previous quote.
 */
export function useSwapQuote(form: SwapForm, slippage: Slippage): SwapQuoteState {
  const wallet = useWallet();
  const account =
    wallet.status === 'connected' && readiness(wallet) === 'ready' ? wallet.address : undefined;

  const params: QuoteParams | undefined =
    account && form.from && form.to && form.value !== undefined && slippage.percent
      ? {
          chainId: SWAP_CHAIN_ID,
          tokenIn: form.from.id,
          tokenOut: form.to.id,
          amount: form.value.toString(),
          slippage: slippage.percent,
          swapper: getAddress(account),
        }
      : undefined;
  const key = params ? JSON.stringify(params) : '';
  const debounced = useDebounced(key);
  const settled = key !== '' && key === debounced;

  const query = useQuery({
    queryKey: ['swap-quote', key],
    queryFn: ({ signal }) => apiPost('/api/v1/swap/quote', params, swapQuoteSchema, signal),
    enabled: settled,
    retry: false,
    // A quote changes only on a new input or when the user asks.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { data, dataUpdatedAt, refetch } = query;
  const expiresAt = data ? dataUpdatedAt + data.ttlSeconds * 1000 : 0;
  const [expiredAt, setExpiredAt] = useState(0);
  useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(() => setExpiredAt(expiresAt), expiresAt - Date.now());
    return () => clearTimeout(timer);
  }, [expiresAt]);

  const refresh = () => void refetch();

  if (!params) return { status: 'idle', refresh };
  if (!settled || query.isFetching) return { status: 'loading', refresh };
  if (query.isError) return { status: 'error', message: swapErrorMessage(query.error), refresh };
  if (!data) return { status: 'loading', refresh };
  return { status: 'ready', data, params, expired: expiredAt === expiresAt, expiresAt, refresh };
}
