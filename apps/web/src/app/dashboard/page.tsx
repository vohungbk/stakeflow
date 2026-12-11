import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { WalletRecentTransactions } from '@/features/history/wallet-recent-transactions';
import { PoolOverview } from '@/features/pool/pool-overview';
import { PositionSummary } from '@/features/position/position-summary';
import { QuickActions } from '@/features/position/quick-actions';
import { DashboardWalletCard } from '@/features/wallet/dashboard-wallet-card';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Track the staking pool, your position, and recent activity."
      />
      <div className="flex flex-col gap-6">
        <DashboardWalletCard />
        <PoolOverview />
        <PositionSummary />
        <QuickActions />
        <WalletRecentTransactions />
      </div>
    </>
  );
}
