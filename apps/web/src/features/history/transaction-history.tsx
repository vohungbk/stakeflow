'use client';

import { DEFAULT_PAGE_SIZE, MAX_PAGE, type Pagination, type Transaction } from '@stakeflow/shared';
import { ArrowUpRight, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useCallback, useDeferredValue, useState, type ReactNode } from 'react';
import { PageHeader } from '@/components/page-header';
import { SectionCard } from '@/components/section-card';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usePool } from '@/features/contracts/use-pool';
import { ConnectWalletPrompt } from '@/features/wallet/connect-wallet-prompt';
import { useWallet } from '@/features/wallet/use-wallet';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import { SEPOLIA_EXPLORER_URL } from '@/lib/explorer';
import { cn } from '@/lib/utils';
import { HistorySummary } from './history-summary';
import { HistoryTable } from './history-table';
import { IndexerNotice } from './indexer-notice';
import { ListSkeleton } from './list-skeleton';
import { MobileHistoryList } from './mobile-history-list';
import { MobileTransactionScreen } from './mobile-transaction-screen';
import { STATUS_LABELS, TYPES, type Tokens } from './presentation';
import { useIndexerStatus, useTransactionList } from './queries';
import { RequestError } from './request-error';
import { TransactionDetailDialog } from './transaction-detail-dialog';
import {
  RangeFilterMenu,
  SearchField,
  StatusFilterChips,
  TypeFilterChips,
  type RangeFilter,
  type StatusFilter,
  type TypeFilter,
} from './transaction-filters';

const CARD = {
  id: 'history-heading',
  title: 'All transactions',
  description: 'New on-chain events can take a few minutes to appear.',
};

const DAY_MS = 24 * 60 * 60_000;

/** The start of a date range, counted back from now. */
function rangeStart(value: RangeFilter): string | undefined {
  return value === 'all' ? undefined : new Date(Date.now() - Number(value) * DAY_MS).toISOString();
}

function PaginationBar({
  pagination: { page, limit, total, totalPages, hasNextPage, hasPreviousPage },
  count,
  onPage,
}: {
  pagination: Pagination;
  /** Rows on this page. */
  count: number;
  onPage: (page: number) => void;
}) {
  const first = (page - 1) * limit + 1;

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted-foreground text-xs" role="status">
        {first}–{first + count - 1} of {total} {total === 1 ? 'transaction' : 'transactions'} · Page{' '}
        {page} of {totalPages}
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

/** The heading of the mobile list. It names the filter that is on. */
function listTitle(type: TypeFilter, status: StatusFilter, narrowed: boolean): string {
  if (type !== 'all') {
    return `${type === 'trading' ? 'Swap' : (TYPES[type].short ?? TYPES[type].label)} activity`;
  }
  if (status !== 'all') {
    return `${status === 'success' ? 'Successful' : STATUS_LABELS[status]} transactions`;
  }
  return narrowed ? 'Matching transactions' : 'Recent transactions';
}

/** The page heading and the explorer link around the history. */
function HistoryPage({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="max-lg:[&_h1+p]:hidden">
        <PageHeader
          title="Transaction History"
          description="Review staking, swaps, and rewards for your connected wallet."
        />
      </div>
      <p className="text-muted-foreground -mt-4 mb-4 text-sm lg:hidden">
        Review your wallet activity · times in UTC
      </p>
      {children}
      <Button variant="link" className="text-selected-foreground mt-3 px-0 has-[>svg]:px-0" asChild>
        <a href={SEPOLIA_EXPLORER_URL} target="_blank" rel="noreferrer">
          View Sepolia explorer
          <ArrowUpRight aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </Button>
    </>
  );
}

function WalletHistory({ wallet }: { wallet: `0x${string}` }) {
  const [type, setType] = useState<TypeFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  // The start of the range is fixed when it is chosen, so the query key does not move.
  const [range, setRange] = useState<{ value: RangeFilter; since?: string }>({ value: 'all' });
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);
  // Below `lg` a transaction opens as a screen of its own, as in the mobile design.
  const [selected, setSelected] = useState<{
    transaction: Transaction;
    view: 'dialog' | 'screen';
  } | null>(null);
  const close = useCallback(() => setSelected(null), []);

  const { stakingToken, rewardToken, owner } = usePool();
  const tokens: Tokens = { staking: stakingToken, reward: rewardToken };
  const isOwner = owner.status === 'ready' && owner.value.toLowerCase() === wallet.toLowerCase();

  const { data, error, isFetching, refetch } = useTransactionList({
    wallet: wallet.toLowerCase(),
    page,
    limit: DEFAULT_PAGE_SIZE,
    category: type === 'trading' ? 'trading' : 'all',
    type: type === 'all' || type === 'trading' ? undefined : type,
    status: status === 'all' ? undefined : status,
    search: deferredSearch || undefined,
    since: range.since,
  });
  const indexer = useIndexerStatus();
  const filtered = type !== 'all' || status !== 'all' || search !== '' || range.value !== 'all';

  /** A changed filter starts again at the first page. */
  function filter<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value);
      setPage(1);
    };
  }

  function refresh() {
    void refetch();
    void indexer.refetch();
  }

  function content(mobile: boolean) {
    // A background poll keeps the rows. A retry after an error shows the skeleton.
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
          description="No transaction of this wallet matches these filters."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setType('all');
                setStatus('all');
                setRange({ value: 'all' });
                setSearch('');
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No transactions yet"
          description="Staking, swap and reward activity of this wallet appears here."
        />
      );
    }

    return (
      <>
        {mobile ? (
          <MobileHistoryList
            transactions={data.data}
            tokens={tokens}
            onSelect={(transaction) => setSelected({ transaction, view: 'screen' })}
          />
        ) : (
          <HistoryTable
            transactions={data.data}
            tokens={tokens}
            selectedHash={selected?.transaction.hash}
            onSelect={(transaction) => setSelected({ transaction, view: 'dialog' })}
          />
        )}
        <PaginationBar pagination={data.pagination} count={data.data.length} onPage={setPage} />
      </>
    );
  }

  const total = data?.pagination.total;
  const screen = selected?.view === 'screen' ? selected.transaction : null;
  const rangeMenu = (
    <RangeFilterMenu
      value={range.value}
      onChange={filter((value: RangeFilter) => setRange({ value, since: rangeStart(value) }))}
    />
  );
  const refreshIcon = <RefreshCw className={isFetching ? 'animate-spin' : undefined} aria-hidden />;

  return (
    <>
      {screen ? <MobileTransactionScreen row={screen} tokens={tokens} onClose={close} /> : null}
      <div className={cn(screen && 'hidden lg:block')}>
        <HistoryPage>
          <div className="flex flex-col gap-4">
            <HistorySummary summary={data?.summary} />
            <Card className="gap-2 p-3 lg:gap-3 lg:px-4 lg:py-3">
              <div className="flex flex-col gap-2 xl:flex-row xl:flex-wrap xl:gap-4">
                <TypeFilterChips value={type} onChange={filter(setType)} isOwner={isOwner} />
                <StatusFilterChips value={status} onChange={filter(setStatus)} />
              </div>
              <SearchField
                className="lg:hidden"
                placeholder="Search token or hash…"
                value={search}
                onChange={filter(setSearch)}
              />
              <div className="flex items-center justify-between gap-3">
                {rangeMenu}
                <SearchField
                  className="hidden lg:block"
                  placeholder="Search token or transaction hash…"
                  value={search}
                  onChange={filter(setSearch)}
                />
                <Button
                  variant="outline"
                  className="max-lg:size-11 max-lg:border-0 max-lg:has-[>svg]:px-0"
                  disabled={isFetching}
                  onClick={refresh}
                >
                  {refreshIcon}
                  <span className="max-lg:sr-only">Refresh</span>
                </Button>
              </div>
            </Card>
            <div className="hidden lg:block">
              <SectionCard {...CARD} aside={<p className="text-info text-sm">Newest first</p>}>
                <IndexerNotice query={indexer} />
                {content(false)}
              </SectionCard>
            </div>
            <section
              aria-labelledby="history-mobile-heading"
              className="flex flex-col gap-2 lg:hidden"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 id="history-mobile-heading" className="text-lg font-semibold">
                  {listTitle(type, status, filtered)}
                </h2>
                {total === undefined ? null : (
                  <p className="text-muted-foreground text-xs font-medium">
                    {total} {filtered ? (total === 1 ? 'result' : 'results') : 'total'}
                  </p>
                )}
              </div>
              <IndexerNotice query={indexer} />
              {content(true)}
            </section>
            <TransactionDetailDialog
              transaction={selected?.view === 'dialog' ? selected.transaction : null}
              tokens={tokens}
              onClose={close}
            />
          </div>
        </HistoryPage>
      </div>
    </>
  );
}

/** History of the connected wallet. Another wallet remounts it, which resets filters and page. */
export function TransactionHistory() {
  const wallet = useWallet();

  if (wallet.status === 'connected') {
    return <WalletHistory key={wallet.address} wallet={wallet.address} />;
  }

  return (
    <HistoryPage>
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
    </HistoryPage>
  );
}
