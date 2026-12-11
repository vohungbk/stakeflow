import Link from 'next/link';
import { SectionCard } from '@/components/section-card';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { ConnectWalletPrompt } from '@/features/wallet/connect-wallet-prompt';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import { HistoryList } from './history-list';
import type { HistoryEntry } from './types';

/** Presentation only. A later milestone supplies indexed entries for a connected wallet. */
export type RecentActivity =
  | { status: 'disconnected' }
  | { status: 'unavailable' }
  | { status: 'connected'; entries: HistoryEntry[] };

function RecentContent({ activity }: { activity: RecentActivity }) {
  if (activity.status === 'disconnected') {
    return (
      <ConnectWalletPrompt
        description="Connect your wallet to view your transactions."
        action={<WalletMenu variant="default" />}
      />
    );
  }

  if (activity.status === 'unavailable') {
    return (
      <EmptyState
        title="History unavailable"
        description="Transaction history for your wallet is not available yet."
      />
    );
  }

  return activity.entries.length > 0 ? (
    <HistoryList entries={activity.entries} />
  ) : (
    <EmptyState
      title="No transactions yet"
      description="Your staking and reward activity appears here after it is indexed."
    />
  );
}

export function RecentTransactions({ activity }: { activity: RecentActivity }) {
  return (
    <SectionCard
      id="recent-heading"
      title="Recent transactions"
      description="Staking and reward activity for this wallet."
      aside={
        activity.status === 'connected' ? (
          <Button variant="ghost" asChild>
            <Link href="/transactions">View all</Link>
          </Button>
        ) : null
      }
    >
      <RecentContent activity={activity} />
    </SectionCard>
  );
}
