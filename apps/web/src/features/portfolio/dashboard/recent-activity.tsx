'use client';

import { DEFAULT_PAGE_SIZE, type Transaction, type TransactionEvent } from '@stakeflow/shared';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePool } from '@/features/contracts/use-pool';
import { MobileStatusBadge, StatusBadge, TypeLabel } from '@/features/history/badges';
import { ListSkeleton } from '@/features/history/list-skeleton';
import { formatTimestamp, TYPES, type Tokens } from '@/features/history/presentation';
import { useTransactionList } from '@/features/history/queries';
import { RequestError } from '@/features/history/request-error';
import { useWallet } from '@/features/wallet/use-wallet';
import { UNAVAILABLE } from '@/lib/constants';
import { formatTokenAmount } from '@/lib/format';

const RECENT_COUNT = 5;

/** Token symbol and amount of the event that gives the transaction its type. */
function activityOf(transaction: Transaction, tokens: Tokens): { token: string; amount: string } {
  const event: TransactionEvent | undefined = transaction.events.find(
    (item) => item.type === transaction.type,
  );
  if (!event || event.token === null || event.amount === null) return { token: '—', amount: '—' };

  const { symbol, decimals } = tokens[event.token];
  const token = symbol.status === 'ready' ? symbol.value : UNAVAILABLE;
  if (decimals.status === 'loading') return { token, amount: 'Loading…' };
  if (decimals.status !== 'ready' || !/^\d+$/.test(event.amount)) {
    return { token, amount: UNAVAILABLE };
  }
  return { token, amount: formatTokenAmount(BigInt(event.amount), decimals.value) };
}

function Activity({ wallet }: { wallet: `0x${string}` }) {
  const { stakingToken, rewardToken } = usePool();
  const tokens: Tokens = { staking: stakingToken, reward: rewardToken };
  // The same request as the dashboard and the history page, so they share one cached result.
  const { data, error, isFetching, refetch } = useTransactionList({
    wallet: wallet.toLowerCase(),
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
  });

  function content() {
    if (isFetching && (!data || error)) return <ListSkeleton rows={3} />;
    if (error) {
      return (
        <div className="px-6 pb-6">
          <RequestError
            title="Could not load recent activity"
            error={error}
            isFetching={isFetching}
            onRetry={() => void refetch()}
          />
        </div>
      );
    }
    if (!data) return <ListSkeleton rows={3} />;

    const rows = data.data.slice(0, RECENT_COUNT);
    if (rows.length === 0) {
      return (
        <div className="px-6 pb-6">
          <EmptyState
            title="No transactions yet"
            description="Your staking and reward activity appears here after it is indexed."
          />
        </div>
      );
    }

    return (
      <div className="@container">
        <div className="hidden @3xl:block">
          <Table>
            <TableHeader className="bg-secondary">
              <TableRow>
                <TableHead className="px-6">Transaction type</TableHead>
                <TableHead>Token</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="px-6">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((transaction) => {
                const { token, amount } = activityOf(transaction, tokens);
                return (
                  <TableRow key={transaction.hash} className="h-14">
                    <TableCell className="px-6">
                      <TypeLabel type={transaction.type} />
                    </TableCell>
                    <TableCell className="font-semibold">{token}</TableCell>
                    <TableCell className="text-right tabular-nums">{amount}</TableCell>
                    <TableCell>{formatTimestamp(transaction.blockTimestamp)}</TableCell>
                    <TableCell className="px-6">
                      <StatusBadge status={transaction.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {/* The rows of the mobile design: activity on the left, date and status on the right. */}
        <ul className="flex flex-col divide-y px-4 pb-2 @3xl:hidden">
          {rows.map((transaction) => {
            const { token, amount } = activityOf(transaction, tokens);
            return (
              <li key={transaction.hash} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-col">
                  <p className="text-sm font-semibold">{TYPES[transaction.type].label}</p>
                  <p className="text-muted-foreground text-xs tabular-nums wrap-anywhere">
                    {amount} {token !== '—' ? token : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <p className="text-muted-foreground text-xs">
                    {formatTimestamp(transaction.blockTimestamp)}
                  </p>
                  <MobileStatusBadge status={transaction.status} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <section aria-labelledby="activity-heading" className="bg-card rounded-xl border">
      <div className="flex items-center justify-between gap-2 px-4 py-2 lg:px-6 lg:py-4">
        <h2 id="activity-heading" className="text-lg font-semibold">
          Recent activity
        </h2>
        <Button variant="link" className="text-selected-foreground px-0 has-[>svg]:px-0" asChild>
          <Link href="/transactions">
            View all<span className="max-lg:sr-only"> transactions</span>
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
      {content()}
    </section>
  );
}

/** Activity of the connected wallet. Another wallet remounts it, so rows never carry over. */
export function RecentActivity() {
  const wallet = useWallet();
  if (wallet.status !== 'connected') return null;
  return <Activity key={wallet.address} wallet={wallet.address} />;
}
