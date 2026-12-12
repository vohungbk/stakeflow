'use client';

import type { Transaction } from '@stakeflow/shared';
import { ArrowUpRight, Copy, SearchX } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { formatEther } from 'viem';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiRequestError } from '@/lib/api';
import { NETWORK_NAME } from '@/lib/constants';
import { explorerTxUrl } from '@/lib/explorer';
import { StatusBadge, TypeLabel } from './badges';
import { eventAmount, formatTimestamp, swapAmount, TYPES, type Tokens } from './presentation';
import { useTransactionDetail } from './queries';
import { RequestError } from './request-error';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-2 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-muted-foreground shrink-0 font-semibold">{label}</dt>
      <dd className="min-w-0 break-all sm:text-right">{children}</dd>
    </div>
  );
}

export function CopyHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <Button
      variant="link"
      size="xs"
      className="touch-target text-info"
      onClick={() => void navigator.clipboard.writeText(hash).then(() => setCopied(true))}
    >
      <Copy aria-hidden />
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </Button>
  );
}

function SwapDetail({ transaction }: { transaction: Transaction }) {
  const { swap, status } = transaction;
  if (!swap) return null;

  const side = (amount: string | null, asset: typeof swap.tokenOut) => {
    const value = swapAmount(amount, asset, asset?.decimals);
    if (!asset) return '—';
    return `${value ?? '—'} ${asset.symbol}`;
  };

  return (
    <>
      <dl className="divide-y border-y text-sm">
        <Field label="Type">
          <span className="inline-flex">
            <TypeLabel type={transaction.type} />
          </span>
        </Field>
        <Field label="Status">
          <StatusBadge status={status} />
        </Field>
        <Field label="Transaction hash">
          <span className="font-mono">{transaction.hash}</span>
          <CopyHash hash={transaction.hash} />
        </Field>
        <Field label="From">
          <span className="font-mono">{swap.from}</span>
        </Field>
        <Field label="To">
          <span className="font-mono">{swap.to}</span>
        </Field>
        <Field label="You paid">{side(swap.amountIn, swap.tokenIn)}</Field>
        <Field label="You received">{side(swap.amountOut, swap.tokenOut)}</Field>
        <Field label="Network fee">
          {swap.fee === null ? '—' : `${formatEther(BigInt(swap.fee))} ETH`}
        </Field>
        <Field label={status === 'pending' ? 'Submitted' : 'Date'}>
          {formatTimestamp(transaction.blockTimestamp)}
        </Field>
        <Field label="Block">{transaction.blockNumber ?? 'Not confirmed yet'}</Field>
      </dl>
      {status === 'failed' ? (
        <p role="note" className="bg-destructive-surface text-destructive rounded-md p-3 text-sm">
          The transaction reverted on-chain. No tokens were swapped.
        </p>
      ) : null}
    </>
  );
}

/**
 * The detail holds the events of every wallet, so its type and wallet can differ from the list.
 * The header repeats those of the selected row.
 */
export function shownAs(transaction: Transaction, row: Transaction): Transaction {
  const matches = transaction.events.some(
    (event) => event.type === row.type && event.walletAddress === row.walletAddress,
  );
  return matches ? row : transaction;
}

function Details({
  transaction,
  row,
  tokens,
}: {
  transaction: Transaction;
  row: Transaction;
  tokens: Tokens;
}) {
  const { type, walletAddress } = shownAs(transaction, row);

  return (
    <>
      <dl className="divide-y border-y text-sm">
        <Field label="Type">
          <span className="inline-flex">
            <TypeLabel type={type} />
          </span>
        </Field>
        <Field label="Status">
          <StatusBadge status={transaction.status} />
        </Field>
        <Field label="Date">{formatTimestamp(transaction.blockTimestamp)}</Field>
        <Field label="Block">{transaction.blockNumber}</Field>
        <Field label="Transaction hash">
          <span className="font-mono">{transaction.hash}</span>
        </Field>
        {walletAddress ? (
          <Field label="Wallet">
            <span className="font-mono">{walletAddress}</span>
          </Field>
        ) : null}
        <Field label="Contract">
          <span className="font-mono">{transaction.contractAddress}</span>
        </Field>
      </dl>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Contract events</h3>
        <ul className="flex flex-col gap-2">
          {transaction.events.map((event) => {
            const amount = eventAmount(event, tokens, true);

            return (
              <li
                key={event.logIndex}
                className="flex flex-col gap-1 rounded-md border p-3 text-sm"
              >
                <p className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold">{TYPES[event.type].label}</span>
                  {amount ? <span className="break-all tabular-nums">{amount}</span> : null}
                </p>
                <p className="text-muted-foreground text-xs">
                  {event.eventName} · log {event.logIndex}
                </p>
                {event.walletAddress && event.walletAddress !== walletAddress ? (
                  <p className="text-muted-foreground font-mono text-xs break-all">
                    {event.walletAddress}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

/** Loads the details of one transaction and shows its loading, missing and error states. */
export function DetailLoader({
  hash,
  children,
}: {
  hash: string;
  children: (transaction: Transaction) => ReactNode;
}) {
  const { data, error, isFetching, refetch } = useTransactionDetail(hash);

  if (data) return children(data);

  if (error) {
    const retry = () => void refetch();

    if (error instanceof ApiRequestError && error.code === 'TRANSACTION_NOT_FOUND') {
      return (
        <EmptyState
          icon={SearchX}
          title="Transaction not found"
          description="It is not in the indexed history. It may still be indexing, or its block was replaced."
          action={
            <Button variant="outline" disabled={isFetching} onClick={retry}>
              Retry
            </Button>
          }
        />
      );
    }

    return (
      <RequestError
        title="Details unavailable"
        error={error}
        isFetching={isFetching}
        onRetry={retry}
      />
    );
  }

  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading transaction details</span>
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-6" />
      ))}
    </div>
  );
}

/** Open while `transaction` is set. The explorer link stays available if the details do not load. */
export function TransactionDetailDialog({
  transaction,
  tokens,
  onClose,
}: {
  transaction: Transaction | null;
  tokens: Tokens;
  onClose: () => void;
}) {
  const url = transaction ? explorerTxUrl(transaction.hash) : undefined;

  return (
    <Dialog open={transaction !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transaction details</DialogTitle>
          <DialogDescription>
            {transaction?.swap ? 'Swap checked against' : 'Indexed contract events on'}{' '}
            {NETWORK_NAME}.
          </DialogDescription>
        </DialogHeader>
        {transaction ? (
          <DetailLoader hash={transaction.hash}>
            {(data) =>
              data.swap ? (
                <SwapDetail transaction={data} />
              ) : (
                <Details transaction={data} row={transaction} tokens={tokens} />
              )
            }
          </DetailLoader>
        ) : null}
        {url ? (
          <Button variant="outline" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              View on Explorer
              <ArrowUpRight aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
