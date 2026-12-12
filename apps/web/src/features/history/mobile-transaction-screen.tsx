'use client';

import type { Transaction } from '@stakeflow/shared';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { formatEther } from 'viem';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NETWORK_NAME } from '@/lib/constants';
import { explorerTxUrl } from '@/lib/explorer';
import { MobileStatusBadge, TypeBadge } from './badges';
import { eventAmount, formatUtc, swapAmount, TYPES, type Tokens } from './presentation';
import { CopyHash, DetailLoader, shownAs } from './transaction-detail-dialog';

const short = (value: string) => `${value.slice(0, 6)}…${value.slice(-4)}`;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="min-w-0 text-right break-words">{children}</dd>
    </div>
  );
}

/** The large amount and the asset line under it. */
function headline(transaction: Transaction, tokens: Tokens) {
  const { swap, type } = transaction;

  if (swap) {
    const paid = swapAmount(swap.amountIn, swap.tokenIn) ?? '—';
    // Only the output asset is shown while its amount is not known.
    const received = [swapAmount(swap.amountOut, swap.tokenOut), swap.tokenOut?.symbol ?? '—']
      .filter(Boolean)
      .join(' ');
    return {
      amount: `${paid} ${swap.tokenIn.symbol} → ${received}`,
      asset: `${swap.tokenIn.symbol} → ${swap.tokenOut?.symbol ?? '—'}`,
    };
  }

  const event = transaction.events.find((item) => item.type === type);
  const token = event?.token ? tokens[event.token] : undefined;
  const name = token?.name.status === 'ready' ? token.name.value : null;
  const symbol = token?.symbol.status === 'ready' ? token.symbol.value : null;

  return {
    amount: eventAmount(event, tokens) ?? TYPES[type].label,
    asset: [name, symbol].filter(Boolean).join(' · '),
  };
}

function Content({ transaction, tokens }: { transaction: Transaction; tokens: Tokens }) {
  const { swap, status, hash, blockNumber } = transaction;
  const { amount, asset } = headline(transaction, tokens);
  const from = swap?.from ?? transaction.walletAddress;
  const to = swap?.to ?? transaction.contractAddress;

  return (
    <>
      <Card className="gap-2.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <TypeBadge type={transaction.type} />
          <MobileStatusBadge status={status} />
        </div>
        <p className="text-[2rem] leading-10 font-semibold tracking-tight break-words tabular-nums">
          {amount}
        </p>
        <p className="text-info flex items-center gap-2 text-sm font-semibold">
          <span title={hash}>{short(hash)}</span>
          <CopyHash hash={hash} />
        </p>
        {asset ? <p className="text-muted-foreground text-sm">{asset}</p> : null}
      </Card>

      <Card className="p-4">
        <dl className="flex flex-col gap-2 text-sm">
          {from ? (
            <Field label="From">
              <span title={from}>{short(from)}</span>
            </Field>
          ) : null}
          <Field label="To">
            <span title={to}>{short(to)}</span>
          </Field>
          <Field label="Network">{NETWORK_NAME}</Field>
          {swap ? (
            <Field label="Network fee">
              {swap.fee === null ? '—' : `${formatEther(BigInt(swap.fee))} ETH`}
            </Field>
          ) : null}
          <Field label={status === 'pending' ? 'Submitted' : 'Timestamp'}>
            {formatUtc(transaction.blockTimestamp)}
          </Field>
          <Field label="Block number">
            {blockNumber === null
              ? 'Not confirmed yet'
              : Number(blockNumber).toLocaleString('en-US')}
          </Field>
        </dl>
      </Card>

      {transaction.events.length > 1 ? (
        <Card className="gap-2 p-4">
          <h2 className="text-sm font-semibold">Contract events</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {transaction.events.map((event) => (
              <li key={event.logIndex} className="flex justify-between gap-2">
                <span className="text-muted-foreground">{TYPES[event.type].label}</span>
                <span className="break-all tabular-nums">{eventAmount(event, tokens) ?? '—'}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {status === 'failed' ? (
        <p
          role="note"
          className="bg-destructive-surface text-destructive rounded-md p-2 text-xs font-medium"
        >
          Transaction reverted
        </p>
      ) : null}
    </>
  );
}

/** The mobile screen of one transaction. It takes the place of the history, below `lg` only. */
export function MobileTransactionScreen({
  row,
  tokens,
  onClose,
}: {
  row: Transaction;
  tokens: Tokens;
  onClose: () => void;
}) {
  // The screen starts at its top, not where the list was scrolled to.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [row.hash]);

  const url = explorerTxUrl(row.hash);

  return (
    <div className="flex flex-col gap-4 lg:hidden">
      <h1 className="text-[2rem] leading-10 font-bold tracking-tight">Transaction details</h1>
      <Button
        variant="link"
        className="text-info h-11 self-start px-0 has-[>svg]:px-0"
        onClick={onClose}
      >
        <ArrowLeft aria-hidden />
        Back to history
      </Button>
      <DetailLoader hash={row.hash}>
        {(transaction) => (
          <Content
            // A staking transaction shows the type and wallet of the selected row.
            transaction={
              transaction.swap ? transaction : { ...transaction, ...pick(transaction, row) }
            }
            tokens={tokens}
          />
        )}
      </DetailLoader>
      {url ? (
        <Button className="h-12 w-full" asChild>
          <a href={url} target="_blank" rel="noreferrer">
            Open Sepolia explorer
            <ArrowUpRight aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      ) : null}
    </div>
  );
}

function pick(transaction: Transaction, row: Transaction) {
  const { type, walletAddress } = shownAs(transaction, row);
  return { type, walletAddress };
}
