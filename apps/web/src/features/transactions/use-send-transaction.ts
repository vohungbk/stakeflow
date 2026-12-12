'use client';

import { useCallback } from 'react';
import { useConfig, type Config } from 'wagmi';
import { getPublicClient, writeContract } from 'wagmi/actions';
import { useRefreshContractReads } from '@/features/contracts/query';
import { CHAIN_ID } from '@/lib/constants';
import { deployment, stakingAbi, tokenAbi } from '@/lib/contracts';
import { isUserRejection, transactionErrorMessage } from './errors';
import { getTransaction, isBusy, setTransaction, type TransactionKind } from './store';

export type TransactionRequest =
  | {
      kind: 'approve' | 'stake' | 'unstake' | 'approveReward' | 'fund';
      amount: bigint;
      summary: string;
    }
  | { kind: 'claim' | 'pause' | 'unpause'; summary: string }
  /** The swap feature checks these itself and returns the call that opens the wallet. */
  | {
      kind: 'approveSwap' | 'swap';
      summary: string;
      prepare: () => Promise<() => Promise<`0x${string}`>>;
      /** Called with the hash once the wallet submitted it, and again if it was repriced. */
      onSubmitted?: (hash: `0x${string}`) => void;
    };

/** Token errors can come through the staking contract, so both sets are needed to decode them. */
const stakingWithTokenErrors = [...stakingAbi, ...tokenAbi.filter((item) => item.type === 'error')];

/**
 * Runs the call without sending it, so a revert is found before the wallet opens. Returns the
 * function that asks the wallet to send the same call. The account and chain are fixed here, so
 * a switch in the wallet cannot redirect it.
 */
async function prepare(
  config: Config,
  account: `0x${string}`,
  request: TransactionRequest,
): Promise<() => Promise<`0x${string}`>> {
  const client = getPublicClient(config, { chainId: CHAIN_ID });
  if (!deployment || !client) throw new Error('Missing deployment record or client.');

  const from = { account, chainId: CHAIN_ID };
  const staking = { address: deployment.staking, abi: stakingWithTokenErrors };

  switch (request.kind) {
    case 'approveSwap':
    case 'swap':
      return request.prepare();
    case 'approve':
    case 'approveReward': {
      const call = {
        address: request.kind === 'approve' ? deployment.stakingToken : deployment.rewardToken,
        abi: tokenAbi,
        functionName: 'approve',
        args: [deployment.staking, request.amount],
      } as const;
      await client.simulateContract({ ...call, account });
      return () => writeContract(config, { ...call, ...from });
    }
    case 'stake':
    case 'unstake': {
      const call = {
        ...staking,
        functionName: request.kind,
        args: [request.amount],
      } as const;
      await client.simulateContract({ ...call, account });
      return () => writeContract(config, { ...call, ...from });
    }
    case 'fund': {
      const call = { ...staking, functionName: 'fundRewards', args: [request.amount] } as const;
      await client.simulateContract({ ...call, account });
      return () => writeContract(config, { ...call, ...from });
    }
    case 'pause':
    case 'unpause': {
      const call = { ...staking, functionName: request.kind } as const;
      await client.simulateContract({ ...call, account });
      return () => writeContract(config, { ...call, ...from });
    }
    case 'claim': {
      const call = { ...staking, functionName: 'claimRewards' } as const;
      await client.simulateContract({ ...call, account });
      return () => writeContract(config, { ...call, ...from });
    }
  }
}

/**
 * Success is reported only for a successful receipt. One confirmation is used, because no
 * confirmation depth is decided yet, so a success is not a claim of finality.
 */
export function useSendTransaction() {
  const config = useConfig();
  const refresh = useRefreshContractReads();

  const waitForReceipt = useCallback(
    async (
      account: `0x${string}`,
      kind: TransactionKind,
      summary: string,
      submitted: `0x${string}`,
      onSubmitted?: (hash: `0x${string}`) => void,
    ) => {
      const base = { kind, summary };
      let hash = submitted;
      let replaced = false;
      setTransaction(account, { ...base, status: 'pending', hash });

      try {
        const client = getPublicClient(config, { chainId: CHAIN_ID });
        if (!client) throw new Error('No client.');

        const receipt = await client.waitForTransactionReceipt({
          hash: submitted,
          onReplaced: ({ reason, transaction }) => {
            hash = transaction.hash;
            // A repriced transaction is the same call. The others are not.
            replaced = reason !== 'repriced';
            if (!replaced) onSubmitted?.(hash);
            setTransaction(account, { ...base, status: 'pending', hash });
          },
        });

        // Refresh first, so a success is never shown next to old values.
        await refresh();

        if (replaced) {
          setTransaction(account, {
            ...base,
            status: 'reverted',
            hash,
            message: 'The transaction was cancelled or replaced in your wallet.',
          });
        } else if (receipt.status === 'reverted') {
          setTransaction(account, {
            ...base,
            status: 'reverted',
            hash,
            message: 'The transaction was reverted on-chain. Nothing was changed by it.',
          });
        } else {
          setTransaction(account, { ...base, status: 'success', hash });
        }
      } catch {
        setTransaction(account, { ...base, status: 'unknown', hash });
      }
    },
    [config, refresh],
  );

  const send = useCallback(
    async (account: `0x${string}`, request: TransactionRequest) => {
      if (isBusy(getTransaction(account))) return;

      const base = { kind: request.kind, summary: request.summary };
      setTransaction(account, { ...base, status: 'preparing' });

      let hash: `0x${string}`;
      try {
        const write = await prepare(config, account, request);
        setTransaction(account, { ...base, status: 'awaiting-wallet' });
        hash = await write();
      } catch (error) {
        if (isUserRejection(error)) {
          setTransaction(account, { ...base, status: 'rejected' });
        } else {
          setTransaction(account, {
            ...base,
            status: 'failed',
            message: transactionErrorMessage(error),
          });
          // The failure can mean that the shown values are out of date.
          void refresh();
        }
        return;
      }

      const onSubmitted = 'onSubmitted' in request ? request.onSubmitted : undefined;
      onSubmitted?.(hash);
      await waitForReceipt(account, request.kind, request.summary, hash, onSubmitted);
    },
    [config, refresh, waitForReceipt],
  );

  return { send, checkAgain: waitForReceipt };
}
