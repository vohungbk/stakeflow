'use client';

import { SectionCard } from '@/components/section-card';
import { Badge } from '@/components/ui/badge';
import { useTransaction } from '@/features/transactions/store';
import { TransactionStatus } from '@/features/transactions/transaction-status';
import { NETWORK_NAME } from '@/lib/constants';
import { FundRewardsForm } from './fund-rewards-form';
import { PoolControls } from './pool-controls';

/** Render only for the owner wallet on Sepolia. The contract makes the final decision. */
export function AdminControls({ account }: { account: `0x${string}` }) {
  const transaction = useTransaction(account);

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <SectionCard
        id="admin-wallet-heading"
        title="Admin wallet"
        description={`Connected on ${NETWORK_NAME}. This wallet is the contract owner.`}
        aside={<Badge variant="success">Authorized</Badge>}
      >
        <p className="font-mono text-sm break-all">{account}</p>
      </SectionCard>
      {transaction ? <TransactionStatus account={account} state={transaction} /> : null}
      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
        <FundRewardsForm account={account} />
        <PoolControls account={account} />
      </div>
    </div>
  );
}
