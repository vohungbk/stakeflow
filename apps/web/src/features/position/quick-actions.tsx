'use client';

import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { readiness, useWallet, type Readiness } from '@/features/wallet/use-wallet';
import { NETWORK_NAME } from '@/lib/constants';

const DESCRIPTIONS: Record<Readiness, string> = {
  disconnected: 'Connect your wallet to enable staking actions.',
  'wrong-network': `Switch to ${NETWORK_NAME} to enable staking actions.`,
  ready: 'Staking actions are not available yet.',
};

export function QuickActions() {
  const description = DESCRIPTIONS[readiness(useWallet())];

  return (
    <SectionCard
      id="actions-heading"
      title="Quick actions"
      description={description}
      aside={
        <div className="grid w-full grid-cols-3 gap-3 md:w-auto" role="group" aria-label="Actions">
          {['Stake', 'Unstake', 'Claim'].map((label) => (
            <Button key={label} variant="outline" className="md:w-28" disabled>
              {label}
            </Button>
          ))}
        </div>
      }
    />
  );
}
