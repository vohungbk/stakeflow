'use client';

import { useState } from 'react';
import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { PoolStatusBadge } from '@/features/contracts/pool-status-badge';
import { useRefreshContractReads } from '@/features/contracts/query';
import { usePool } from '@/features/contracts/use-pool';
import { ConfirmDialog } from '@/features/transactions/confirm-dialog';
import { isBusy, useTransaction } from '@/features/transactions/store';
import { useSendTransaction } from '@/features/transactions/use-send-transaction';
import { POOL_NAME } from '@/lib/constants';

const ACTIONS = {
  pause: {
    label: 'Pause pool',
    title: 'Confirm pause',
    description:
      'New stakes are blocked. Unstake, claim and reward funding keep working, and rewards keep accruing.',
    change: 'Active → Paused',
  },
  unpause: {
    label: 'Unpause pool',
    title: 'Confirm unpause',
    description: 'New stakes are allowed again.',
    change: 'Paused → Active',
  },
} as const;

/** Offers only the action that fits the current pause status. */
export function PoolControls({ account }: { account: `0x${string}` }) {
  const { paused, isFetching } = usePool();
  const transaction = useTransaction(account);
  const { send } = useSendTransaction();
  const refresh = useRefreshContractReads();
  // The action is kept, so a status change cannot swap the content of an open dialog.
  const [confirming, setConfirming] = useState<keyof typeof ACTIONS>();

  const current = paused.status === 'ready' ? (paused.value ? 'unpause' : 'pause') : undefined;
  const busy = isBusy(transaction);
  const dialog = ACTIONS[confirming ?? current ?? 'pause'];

  return (
    <SectionCard
      id="controls-heading"
      title="Pool controls"
      description="Pause blocks new stakes only. Unstake and claim always work."
      aside={<PoolStatusBadge paused={paused} />}
    >
      {current ? (
        <Button
          variant="outline"
          className="h-12 lg:h-12"
          disabled={busy}
          onClick={() => {
            setConfirming(current);
            // The shown status can be up to 30 seconds old.
            void refresh();
          }}
        >
          {ACTIONS[current].label}
        </Button>
      ) : (
        <p className="text-muted-foreground text-sm">
          The pause status is not available yet, so no action is offered.
        </p>
      )}
      <ConfirmDialog
        open={confirming !== undefined}
        onOpenChange={(open) => {
          if (!open) setConfirming(undefined);
        }}
        title={dialog.title}
        description={dialog.description}
        amountLabel="Pool status"
        amount={dialog.change}
        disabled={busy || isFetching || confirming !== current}
        onConfirm={() => {
          if (confirming) void send(account, { kind: confirming, summary: POOL_NAME });
        }}
      />
    </SectionCard>
  );
}
