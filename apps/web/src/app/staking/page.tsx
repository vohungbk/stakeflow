import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { StakingWorkspace } from '@/features/staking/staking-workspace';
import { TokenCard } from '@/features/staking/token-card';
import { NETWORK_NAME, TOKEN_SYMBOL } from '@/lib/constants';

export const metadata: Metadata = { title: 'Staking' };

export default function StakingPage() {
  return (
    <>
      <PageHeader
        title="Staking"
        description={`Manage your ${TOKEN_SYMBOL} position on ${NETWORK_NAME}.`}
      />
      <div className="flex flex-col gap-6">
        <TokenCard />
        <StakingWorkspace />
      </div>
    </>
  );
}
