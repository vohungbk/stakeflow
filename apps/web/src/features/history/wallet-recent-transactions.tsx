'use client';

import { DEFAULT_PAGE_SIZE, type Transaction } from '@stakeflow/shared';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { SectionCard } from '@/components/section-card';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { usePool } from '@/features/contracts/use-pool';
import { ConnectWalletPrompt } from '@/features/wallet/connect-wallet-prompt';
import { useWallet } from '@/features/wallet/use-wallet';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import { ListSkeleton } from './list-skeleton';
import type { Tokens } from './presentation';
import { useTransactionList } from './queries';
import { RequestError } from './request-error';
import { TransactionDetailDialog } from './transaction-detail-dialog';
import { TransactionList } from './transaction-list';

const RECENT_COUNT = 5;

function RecentCard({ aside, children }: { aside?: ReactNode; children: ReactNode }) {
  return (
    <SectionCard
      id="recent-heading"
      title="Recent transactions"
      description="Staking and reward activity for this wallet."
      aside={aside}
    >
      {children}
    </SectionCard>
  );
}

function Recent({ wallet }: { wallet: `0x${string}` }) {
  const [selected, setSelected] = useState<Transaction | null>(null);
  const { stakingToken, rewardToken } = usePool();
  const tokens: Tokens = { staking: stakingToken, reward: rewardToken };
  // The same request as the first page of the history, so both pages share one cached result.
  const { data, error, isFetching, refetch } = useTransactionList({
    wallet: wallet.toLowerCase(),
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
  });

  function content() {
    if (isFetching && (!data || error)) return <ListSkeleton rows={3} />;

    if (error) {
      return (
        <RequestError
          title="Could not load transactions"
          error={error}
          isFetching={isFetching}
          onRetry={() => void refetch()}
        />
      );
    }

    if (!data) return <ListSkeleton rows={3} />;

    return data.data.length > 0 ? (
      <TransactionList
        transactions={data.data.slice(0, RECENT_COUNT)}
        tokens={tokens}
        onSelect={setSelected}
      />
    ) : (
      <EmptyState
        title="No transactions yet"
        description="Your staking and reward activity appears here after it is indexed."
      />
    );
  }

  return (
    <RecentCard
      aside={
        <Button variant="ghost" asChild>
          <Link href="/transactions">View all</Link>
        </Button>
      }
    >
      {content()}
      <TransactionDetailDialog
        transaction={selected}
        tokens={tokens}
        onClose={() => setSelected(null)}
      />
    </RecentCard>
  );
}

/** Recent activity of the connected wallet. Another wallet remounts it. */
export function WalletRecentTransactions() {
  const wallet = useWallet();

  if (wallet.status === 'connected') {
    return <Recent key={wallet.address} wallet={wallet.address} />;
  }

  return (
    <RecentCard>
      {wallet.status === 'connecting' ? (
        <ListSkeleton rows={3} />
      ) : (
        <ConnectWalletPrompt
          description="Connect your wallet to view your transactions."
          action={<WalletMenu variant="default" />}
        />
      )}
    </RecentCard>
  );
}
