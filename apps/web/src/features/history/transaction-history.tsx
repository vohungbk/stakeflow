'use client';

import { DEFAULT_PAGE_SIZE, MAX_PAGE, type Pagination, type Transaction } from '@stakeflow/shared';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { SectionCard } from '@/components/section-card';
import { EmptyState } from '@/components/states/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { usePool } from '@/features/contracts/use-pool';
import { ConnectWalletPrompt } from '@/features/wallet/connect-wallet-prompt';
import { shortAddress, useWallet } from '@/features/wallet/use-wallet';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import { IndexerNotice } from './indexer-notice';
import { ListSkeleton } from './list-skeleton';
import type { Tokens } from './presentation';
import { useIndexerStatus, useTransactionList } from './queries';
import { RequestError } from './request-error';
import { TransactionDetailDialog } from './transaction-detail-dialog';
import {
  StatusFilterMenu,
  TypeFilterTabs,
  type StatusFilter,
  type TypeFilter,
} from './transaction-filters';
import { TransactionList } from './transaction-list';

const CARD = {
  id: 'history-heading',
  title: 'Your activity',
  description: 'New on-chain events can take a few minutes to appear.',
};

function PaginationBar({
  pagination: { page, total, totalPages, hasNextPage, hasPreviousPage },
  onPage,
}: {
  pagination: Pagination;
  onPage: (page: number) => void;
}) {
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted-foreground text-sm" role="status">
        {total} {total === 1 ? 'transaction' : 'transactions'} · Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={!hasPreviousPage} onClick={() => onPage(page - 1)}>
          <ChevronLeft aria-hidden />
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={!hasNextPage || page >= MAX_PAGE}
          onClick={() => onPage(page + 1)}
        >
          Next
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  );
}

function WalletHistory({ wallet }: { wallet: `0x${string}` }) {
  const [type, setType] = useState<TypeFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);

  const { stakingToken, rewardToken, owner } = usePool();
  const tokens: Tokens = { staking: stakingToken, reward: rewardToken };
  const isOwner = owner.status === 'ready' && owner.value.toLowerCase() === wallet.toLowerCase();

  const { data, error, isFetching, refetch } = useTransactionList({
    wallet: wallet.toLowerCase(),
    page,
    limit: DEFAULT_PAGE_SIZE,
    type: type === 'all' ? undefined : type,
    status: status === 'all' ? undefined : status,
  });
  const indexer = useIndexerStatus();
  const filtered = type !== 'all' || status !== 'all';

  function content() {
    if (isFetching && (!data || error)) return <ListSkeleton />;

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

    if (!data) return <ListSkeleton />;

    if (data.data.length === 0) {
      // The history can shrink after a reorganization, which leaves this page past the end.
      if (page > 1) {
        return (
          <EmptyState
            title="No transactions on this page"
            description="The history changed since you opened this page."
            action={
              <Button variant="outline" onClick={() => setPage(1)}>
                Go to page 1
              </Button>
            }
          />
        );
      }

      return filtered ? (
        <EmptyState
          title="No matching transactions"
          description="No indexed transaction of this wallet matches these filters."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setType('all');
                setStatus('all');
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No transactions yet"
          description="Staking and reward activity of this wallet appears here after it is indexed."
        />
      );
    }

    return (
      <>
        <TransactionList transactions={data.data} tokens={tokens} onSelect={setSelected} />
        <PaginationBar pagination={data.pagination} onPage={setPage} />
      </>
    );
  }

  return (
    <SectionCard
      {...CARD}
      aside={
        <Badge variant="neutral">
          <span className="sr-only">Connected wallet </span>
          <span className="font-mono">{shortAddress(wallet)}</span>
        </Badge>
      }
    >
      <Tabs
        value={type}
        onValueChange={(value) => {
          setType(value as TypeFilter);
          setPage(1);
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TypeFilterTabs isOwner={isOwner} />
          <div className="flex gap-2">
            <StatusFilterMenu
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
            <Button
              variant="outline"
              disabled={isFetching}
              onClick={() => {
                void refetch();
                void indexer.refetch();
              }}
            >
              <RefreshCw className={isFetching ? 'animate-spin' : undefined} aria-hidden />
              Refresh
            </Button>
          </div>
        </div>
        <TabsContent value={type} className="flex flex-col gap-4 pt-2">
          <IndexerNotice query={indexer} />
          {content()}
        </TabsContent>
      </Tabs>
      <TransactionDetailDialog
        transaction={selected}
        tokens={tokens}
        onClose={() => setSelected(null)}
      />
    </SectionCard>
  );
}

/** History of the connected wallet. Another wallet remounts it, which resets filters and page. */
export function TransactionHistory() {
  const wallet = useWallet();

  if (wallet.status === 'connected') {
    return <WalletHistory key={wallet.address} wallet={wallet.address} />;
  }

  return (
    <SectionCard {...CARD}>
      {wallet.status === 'connecting' ? (
        <ListSkeleton />
      ) : (
        <ConnectWalletPrompt
          description="Connect your wallet to view your on-chain activity."
          action={<WalletMenu variant="default" />}
        />
      )}
    </SectionCard>
  );
}
