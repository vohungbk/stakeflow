'use client';

import { useState } from 'react';
import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { amountRead } from '@/features/contracts/format-read';
import { useRefreshContractReads } from '@/features/contracts/query';
import { readText } from '@/features/contracts/read';
import { usePool } from '@/features/contracts/use-pool';
import { useWalletPosition } from '@/features/contracts/use-wallet-position';
import { ConfirmDialog } from '@/features/transactions/confirm-dialog';
import { isBusy, useTransaction } from '@/features/transactions/store';
import { useSendTransaction } from '@/features/transactions/use-send-transaction';

export function ClaimRewards({ account }: { account: `0x${string}` | undefined }) {
  const { rewardToken, availableRewards } = usePool();
  const { pendingRewards, isFetching } = useWalletPosition();
  const transaction = useTransaction(account);
  const { send } = useSendTransaction();
  const refresh = useRefreshContractReads();
  const [confirming, setConfirming] = useState(false);

  const claimable =
    Boolean(account) &&
    pendingRewards.status === 'ready' &&
    pendingRewards.value > 0n &&
    !isBusy(transaction);
  const estimate = readText(amountRead(pendingRewards, rewardToken, 8));
  const exhausted = availableRewards.status === 'ready' && availableRewards.value === 0n;

  return (
    <SectionCard id="claim-heading" title="Claim rewards" description={`Pending now: ${estimate}`}>
      {exhausted ? (
        <p className="text-muted-foreground text-xs">
          The reward funding is used up. No new rewards build up until the pool is funded again.
        </p>
      ) : null}
      <Button
        className="h-12 lg:h-12"
        disabled={!claimable}
        onClick={() => {
          setConfirming(true);
          // The shown value can be up to 30 seconds old.
          void refresh();
        }}
      >
        Claim Rewards
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Confirm claim"
        description="This is an estimate. The contract sets the exact amount when the transaction runs."
        amountLabel="Expected rewards"
        amount={estimate}
        disabled={!claimable || isFetching}
        onConfirm={() => {
          if (account) void send(account, { kind: 'claim', summary: `about ${estimate}` });
        }}
      />
    </SectionCard>
  );
}
