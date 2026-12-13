import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { StakingWorkspace } from '@/features/staking/staking-workspace';
import { TokenCard } from '@/features/staking/token-card';
import { NETWORK_NAME, POOL_NAME } from '@/lib/constants';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Staking',
  description: `Stake test tokens in the ${POOL_NAME} on ${NETWORK_NAME}, earn reward tokens, and claim or unstake from your own wallet.`,
  path: '/staking',
  index: true,
});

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
