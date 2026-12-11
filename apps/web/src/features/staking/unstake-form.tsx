'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { amountRead } from '@/features/contracts/format-read';
import { readText } from '@/features/contracts/read';
import { usePool } from '@/features/contracts/use-pool';
import { useWalletPosition } from '@/features/contracts/use-wallet-position';
import { ConfirmDialog } from '@/features/transactions/confirm-dialog';
import { getTransaction, isBusy, useTransaction } from '@/features/transactions/store';
import { useSendTransaction } from '@/features/transactions/use-send-transaction';
import { AmountField, useAmountInput } from './amount-form';

export function UnstakeForm({ account }: { account: `0x${string}` | undefined }) {
  const { stakingToken } = usePool();
  const { stakedBalance } = useWalletPosition();
  const input = useAmountInput(stakingToken, stakedBalance);
  const transaction = useTransaction(account);
  const { send } = useSendTransaction();
  const [confirming, setConfirming] = useState(false);

  const value = input.amount.value;
  const canSubmit = Boolean(account) && value !== undefined && !isBusy(transaction);
  const { decimals } = stakingToken;
  const summary =
    value === undefined || decimals.status !== 'ready'
      ? ''
      : readText(amountRead({ status: 'ready', value }, stakingToken, decimals.value));

  async function submit() {
    if (!account || value === undefined) return;
    await send(account, { kind: 'unstake', amount: value, summary });
    if (getTransaction(account)?.status === 'success') input.setText('');
  }

  return (
    <>
      <AmountField
        id="unstake-amount"
        label="Amount to unstake"
        availableLabel="Available to unstake"
        token={stakingToken}
        limit={stakedBalance}
        input={input}
        disabled={!account || isBusy(transaction)}
      />
      <Button className="h-12 lg:h-12" disabled={!canSubmit} onClick={() => setConfirming(true)}>
        Unstake
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Confirm unstake"
        description="These tokens leave the pool and return to your wallet."
        amountLabel="Amount"
        amount={summary}
        disabled={!canSubmit}
        onConfirm={() => void submit()}
      />
    </>
  );
}
