'use client';

import { Button } from '@/components/ui/button';
import { NETWORK_NAME } from '@/lib/constants';
import { explorerTxUrl } from '@/lib/explorer';
import { setTransaction, type TransactionKind, type TransactionState } from './store';
import { useSendTransaction } from './use-send-transaction';

const LABELS: Record<TransactionKind, string> = {
  approve: 'Approval',
  stake: 'Stake',
  unstake: 'Unstake',
  claim: 'Claim rewards',
  approveReward: 'Reward approval',
  fund: 'Fund rewards',
  pause: 'Pause staking',
  unpause: 'Unpause staking',
  approveSwap: 'Swap approval',
  swap: 'Swap',
};

function describe(state: TransactionState): { text: string; tone: string } {
  switch (state.status) {
    case 'preparing':
      return { text: 'Checking the transaction…', tone: 'text-muted-foreground' };
    case 'awaiting-wallet':
      return { text: 'Confirm the request in your wallet.', tone: 'text-info' };
    case 'pending':
      return { text: `Submitted. Waiting for ${NETWORK_NAME} to confirm it.`, tone: 'text-info' };
    case 'success':
      return { text: 'Confirmed successfully.', tone: 'text-success' };
    case 'reverted':
      return { text: state.message, tone: 'text-warning' };
    case 'unknown':
      return {
        text: 'Status unknown. The transaction can still succeed. Check again before you retry.',
        tone: 'text-warning',
      };
    case 'rejected':
      return {
        text: 'Request rejected in your wallet. Nothing was sent.',
        tone: 'text-muted-foreground',
      };
    case 'failed':
      return { text: state.message, tone: 'text-warning' };
  }
}

export function TransactionStatus({
  account,
  state,
}: {
  account: `0x${string}`;
  state: TransactionState;
}) {
  const { checkAgain } = useSendTransaction();
  const { text, tone } = describe(state);
  const url = 'hash' in state ? explorerTxUrl(state.hash) : undefined;
  const running = ['preparing', 'awaiting-wallet', 'pending'].includes(state.status);

  return (
    <div
      role={tone === 'text-warning' ? 'alert' : 'status'}
      className="flex flex-col gap-2 rounded-md border p-4 text-sm"
    >
      <p className="font-semibold">
        {LABELS[state.kind]} · {state.summary}
      </p>
      <p className={tone}>{text}</p>
      {url && 'hash' in state ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-primary break-all underline underline-offset-4"
        >
          View on Sepolia Etherscan: {state.hash}
        </a>
      ) : null}
      {running ? null : (
        <div className="flex flex-wrap gap-2">
          {state.status === 'unknown' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void checkAgain(account, state.kind, state.summary, state.hash)}
            >
              Check again
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={() => setTransaction(account, undefined)}>
            Dismiss
          </Button>
        </div>
      )}
    </div>
  );
}
