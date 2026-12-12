'use client';

import { useCallback, useSyncExternalStore } from 'react';

export type TransactionKind =
  | 'approve'
  | 'stake'
  | 'unstake'
  | 'claim'
  | 'approveReward'
  | 'fund'
  | 'pause'
  | 'unpause'
  | 'approveSwap'
  | 'swap';

export type TransactionState = {
  kind: TransactionKind;
  /** The amount as entered or read before the request. For a claim it is an estimate. */
  summary: string;
} & (
  | { status: 'preparing' }
  | { status: 'awaiting-wallet' }
  | { status: 'pending'; hash: `0x${string}` }
  | { status: 'success'; hash: `0x${string}` }
  | { status: 'reverted'; hash: `0x${string}`; message: string }
  /** The hash is known, but the receipt could not be read. It is not a failure. */
  | { status: 'unknown'; hash: `0x${string}` }
  | { status: 'rejected' }
  | { status: 'failed'; message: string }
);

/** A running or unresolved transaction blocks the next one of the same account. */
export function isBusy(state: TransactionState | undefined): boolean {
  return (
    state?.status === 'preparing' ||
    state?.status === 'awaiting-wallet' ||
    state?.status === 'pending' ||
    state?.status === 'unknown'
  );
}

// Kept outside React, so leaving the page or switching accounts cannot allow a second submission.
// It is not kept across a reload.
const states = new Map<`0x${string}`, TransactionState>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTransaction(account: `0x${string}`): TransactionState | undefined {
  return states.get(account);
}

export function setTransaction(account: `0x${string}`, state: TransactionState | undefined) {
  if (state) states.set(account, state);
  else states.delete(account);
  listeners.forEach((listener) => listener());
}

/** The latest transaction of this account. Another account never sees it. */
export function useTransaction(account: `0x${string}` | undefined): TransactionState | undefined {
  const snapshot = useCallback(() => (account ? states.get(account) : undefined), [account]);
  return useSyncExternalStore(subscribe, snapshot, () => undefined);
}
