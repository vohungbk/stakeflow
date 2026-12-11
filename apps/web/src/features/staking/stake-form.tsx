'use client';

import { Button } from '@/components/ui/button';
import { amountRead, symbolOr } from '@/features/contracts/format-read';
import { readText } from '@/features/contracts/read';
import { useAllowance } from '@/features/contracts/use-allowance';
import { usePool } from '@/features/contracts/use-pool';
import { useWalletPosition } from '@/features/contracts/use-wallet-position';
import { getTransaction, isBusy, useTransaction } from '@/features/transactions/store';
import { useSendTransaction } from '@/features/transactions/use-send-transaction';
import { AmountField, useAmountInput } from './amount-form';
import { TransactionSteps } from './transaction-steps';

export function StakeForm({ account }: { account: `0x${string}` | undefined }) {
  const { stakingToken, paused } = usePool();
  const { walletBalance } = useWalletPosition();
  const { allowance, isFetching } = useAllowance();
  const input = useAmountInput(stakingToken, walletBalance);
  const transaction = useTransaction(account);
  const { send } = useSendTransaction();

  const value = input.amount.value;
  const symbol = symbolOr(stakingToken, 'tokens');
  const isPaused = paused.status === 'ready' && paused.value;
  const open = paused.status === 'ready' && !paused.value;
  const approved = value !== undefined && allowance.status === 'ready' && allowance.value >= value;
  // An allowance that is being read again is not trusted.
  const canSubmit =
    Boolean(account) &&
    open &&
    value !== undefined &&
    allowance.status === 'ready' &&
    !isFetching &&
    !isBusy(transaction);

  async function submit(kind: 'approve' | 'stake') {
    const { decimals } = stakingToken;
    if (!account || value === undefined || decimals.status !== 'ready') return;
    const summary = readText(amountRead({ status: 'ready', value }, stakingToken, decimals.value));
    await send(account, { kind, amount: value, summary });
    const result = getTransaction(account);
    if (kind === 'stake' && result?.status === 'success') input.setText('');
  }

  return (
    <>
      <AmountField
        id="stake-amount"
        label="Amount to stake"
        availableLabel="Available in wallet"
        token={stakingToken}
        limit={walletBalance}
        input={input}
        disabled={!account || isBusy(transaction)}
      />
      <p className="text-muted-foreground text-xs">
        Approved for the pool: {readText(amountRead(allowance, stakingToken))}
      </p>
      {isPaused ? (
        <p className="bg-info-surface rounded-md border p-4 text-sm">
          The pool is paused, so new stakes are blocked. Unstake and claim still work.
        </p>
      ) : null}
      <TransactionSteps
        approveStep={{
          kind: 'approve',
          title: `Approve ${symbol}`,
          detail: 'Allow the pool to use this exact amount',
        }}
        actionStep={{
          kind: 'stake',
          title: `Stake ${symbol}`,
          detail: 'Deposit tokens into the pool',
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
          onClick={() => void submit('approve')}
        >
          Approve {symbol}
        </Button>
        <Button
          className="h-12 lg:h-12"
          disabled={!canSubmit || !approved}
          onClick={() => void submit('stake')}
        >
          Stake
        </Button>
      </div>
    </>
  );
}
