'use client';

import { useState } from 'react';
import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { amountRead, symbolOr } from '@/features/contracts/format-read';
import { readText } from '@/features/contracts/read';
import { ReadsNotice } from '@/features/contracts/reads-notice';
import { usePool } from '@/features/contracts/use-pool';
import { useRewardWallet } from '@/features/contracts/use-reward-wallet';
import { AmountField, useAmountInput } from '@/features/staking/amount-form';
import { TransactionSteps } from '@/features/staking/transaction-steps';
import { ConfirmDialog } from '@/features/transactions/confirm-dialog';
import { getTransaction, isBusy, useTransaction } from '@/features/transactions/store';
import { useSendTransaction } from '@/features/transactions/use-send-transaction';

export function FundRewardsForm({ account }: { account: `0x${string}` }) {
  const { rewardToken } = usePool();
  const { balance, allowance, failed, isFetching } = useRewardWallet(account);
  const input = useAmountInput(rewardToken, balance);
  const transaction = useTransaction(account);
  const { send } = useSendTransaction();
  const [confirming, setConfirming] = useState(false);

  const value = input.amount.value;
  const { decimals } = rewardToken;
  const symbol = symbolOr(rewardToken, 'reward tokens');
  const approved = value !== undefined && allowance.status === 'ready' && allowance.value >= value;
  // An allowance that is being read again is not trusted.
  const canSubmit =
    value !== undefined && allowance.status === 'ready' && !isFetching && !isBusy(transaction);
  const summary =
    value === undefined || decimals.status !== 'ready'
      ? ''
      : readText(amountRead({ status: 'ready', value }, rewardToken, decimals.value));

  async function submit(kind: 'approveReward' | 'fund') {
    if (value === undefined) return;
    await send(account, { kind, amount: value, summary });
    const result = getTransaction(account);
    if (kind === 'fund' && result?.status === 'success') input.setText('');
  }

  return (
    <SectionCard
      id="funding-heading"
      title="Fund rewards"
      description={`Deposit ${symbol} into the pool's reward balance.`}
    >
      <AmountField
        id="reward-amount"
        label="Reward amount"
        availableLabel="Available in wallet"
        token={rewardToken}
        limit={balance}
        input={input}
        disabled={isBusy(transaction)}
      />
      <p className="text-muted-foreground text-xs">
        Approved for the pool: {readText(amountRead(allowance, rewardToken))}
      </p>
      <TransactionSteps
        approveStep={{
          kind: 'approveReward',
          title: `Approve ${symbol}`,
          detail: 'Allow the pool to use this exact amount',
        }}
        actionStep={{
          kind: 'fund',
          title: `Fund ${symbol}`,
          detail: 'Add tokens to the reward funding',
        }}
        hasAmount={value !== undefined}
        approved={approved}
        transaction={transaction}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          variant={approved ? 'outline' : 'default'}
          className="h-12 lg:h-12"
          disabled={!canSubmit || approved}
          onClick={() => void submit('approveReward')}
        >
          Approve {symbol}
        </Button>
        <Button
          className="h-12 lg:h-12"
          disabled={!canSubmit || !approved}
          onClick={() => setConfirming(true)}
        >
          Review funding
        </Button>
      </div>
      <ReadsNotice failed={failed} isFetching={isFetching} />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Confirm funding"
        description="These tokens move from your wallet to the pool's reward funding. They cannot be withdrawn by the admin."
        amountLabel="Amount"
        amount={summary}
        disabled={!canSubmit || !approved}
        onConfirm={() => void submit('fund')}
      />
    </SectionCard>
  );
}
