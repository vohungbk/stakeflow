import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { SectionCard } from '@/components/section-card';
import { RecentTransactions } from '@/features/history/recent-transactions';
import { PoolOverview } from '@/features/pool/pool-overview';
import { PositionSummary } from '@/features/position/position-summary';
import { QuickActions } from '@/features/position/quick-actions';
import { WalletMenu } from '@/features/wallet/wallet-menu';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Track the staking pool, your position, and recent activity."
      />
      <div className="flex flex-col gap-6">
        {/* The M2 mobile dashboard leads with the connect prompt. */}
        <SectionCard
          id="connect-heading"
          title="Wallet not connected"
          description="Connect your wallet to view balances and transactions."
          className="lg:hidden"
        >
          <WalletMenu variant="default" />
        </SectionCard>
        <PoolOverview />
        <PositionSummary />
        <QuickActions />
        {/* No wallet integration exists yet, so the wallet is always disconnected. */}
        <RecentTransactions activity={{ status: 'disconnected' }} />
      </div>
    </>
  );
}
