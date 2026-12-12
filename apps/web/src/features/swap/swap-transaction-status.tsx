'use client';

import { isBusy } from '@/features/transactions/store';
import { TransactionStatus } from '@/features/transactions/transaction-status';
import type { SwapExecution } from './use-swap-execution';

/** The swap or approval of this account, or another transaction that blocks a swap. */
export function SwapTransactionStatus({ execution }: { execution: SwapExecution }) {
  const { account, transaction } = execution;
  if (!account || !transaction) return null;

  const ownKind = transaction.kind === 'swap' || transaction.kind === 'approveSwap';
  if (!ownKind && !isBusy(transaction)) return null;

  return <TransactionStatus account={account} state={transaction} />;
}
