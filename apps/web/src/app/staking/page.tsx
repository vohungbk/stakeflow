import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { StakingWorkspace } from '@/features/staking/staking-workspace';
import { TokenCard } from '@/features/staking/token-card';
import { NETWORK_NAME } from '@/lib/constants';

export const metadata: Metadata = { title: 'Staking' };

export default function StakingPage() {
  return (
    <>
      <PageHeader
        title="Staking"
        description={`Manage your staking position on ${NETWORK_NAME}.`}
      />
      <div className="flex flex-col gap-4 lg:gap-6">
        {/* The mobile design starts with the form, so the token card follows it. */}
        <div className="max-lg:order-1">
          <TokenCard />
        </div>
        <StakingWorkspace />
      </div>
    </>
  );
}
