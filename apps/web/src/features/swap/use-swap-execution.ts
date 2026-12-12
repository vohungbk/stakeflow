'use client';

import {
  isSwapTarget,
  SWAP_CHAIN_ID,
  SWAP_PROXY_ADDRESS,
  swapApprovalSchema,
  swapTransactionSchema,
} from '@stakeflow/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useConfig, useReadContracts } from 'wagmi';
import { getConnection, getPublicClient, sendTransaction, writeContract } from 'wagmi/actions';
import { CONTRACT_SCOPE } from '@/features/contracts/query';
import { registerSwap } from '@/features/history/register-swap';
import { TransactionCheckError } from '@/features/transactions/errors';
import { getTransaction, isBusy, useTransaction } from '@/features/transactions/store';
import { useSendTransaction } from '@/features/transactions/use-send-transaction';
import { useWallet } from '@/features/wallet/use-wallet';
import { apiPost } from '@/lib/api';
import { tokenAbi } from '@/lib/contracts';
import { formatTokenAmount } from '@/lib/format';
import { swapErrorMessage } from './errors';
import type { SwapForm } from './use-swap-form';
import type { QuoteParams, SwapQuoteState } from './use-swap-quote';

export type SwapStep =
  | { status: 'unavailable'; reason: string }
  /** `retry` reads the allowance again. */
  | { status: 'checking' }
  | { status: 'allowance-error'; retry: () => void }
  | { status: 'approve'; run: () => void }
  | { status: 'swap'; run: () => void };

/** The API answer, or a message that can be shown. */
async function request<T>(call: Promise<T>): Promise<T> {
  try {
    return await call;
  } catch (error) {
    throw new TransactionCheckError(swapErrorMessage(error));
  }
}

/**
 * Approval and swap of the quoted parameters with the connected wallet. The allowance is read from
 * the token contract, and each transaction is checked again right before the wallet opens.
 */
export function useSwapExecution(form: SwapForm, quote: SwapQuoteState) {
  const config = useConfig();
  const wallet = useWallet();
  const account = wallet.status === 'connected' ? wallet.address : undefined;
  const transaction = useTransaction(account);
  const { send } = useSendTransaction();
  const queryClient = useQueryClient();

  const token = form.from?.contractAddress ?? undefined;
  const allowance = useReadContracts({
    contracts:
      account && token
        ? [
            {
              address: token,
              abi: tokenAbi,
              chainId: SWAP_CHAIN_ID,
              functionName: 'allowance',
              args: [account, SWAP_PROXY_ADDRESS],
            } as const,
          ]
        : [],
    scopeKey: CONTRACT_SCOPE,
    query: { enabled: Boolean(account && token), staleTime: 0 },
  });
  const allowed = allowance.data?.[0]?.status === 'success' ? allowance.data[0].result : undefined;

  /** The wallet must still be the one of the quote. */
  function assertWallet(params: QuoteParams) {
    const current = getConnection(config);
    if (
      current.address?.toLowerCase() !== params.swapper.toLowerCase() ||
      current.chainId !== params.chainId
    ) {
      throw new TransactionCheckError('The wallet account or network changed. Get a new quote.');
    }
  }

  async function prepareApproval(params: QuoteParams, erc20: `0x${string}`, current: bigint) {
    const { spender, resetRequired } = await request(
      apiPost(
        '/api/v1/swap/approval',
        {
          chainId: params.chainId,
          tokenIn: params.tokenIn,
          tokenOut: params.tokenOut,
          amount: params.amount,
          swapper: params.swapper,
        },
        swapApprovalSchema,
      ),
    );
    if (spender.toLowerCase() !== SWAP_PROXY_ADDRESS.toLowerCase()) {
      throw new TransactionCheckError('The provider asked to approve an unknown contract.');
    }

    const client = getPublicClient(config, { chainId: SWAP_CHAIN_ID });
    if (!client) throw new Error('No client.');
    const call = {
      address: erc20,
      abi: tokenAbi,
      functionName: 'approve',
      // The exact amount, never unlimited. Some tokens need a reset to zero first.
      args: [spender, resetRequired && current > 0n ? 0n : BigInt(params.amount)],
    } as const;
    await client.simulateContract({ ...call, account: params.swapper });

    assertWallet(params);
    return () =>
      writeContract(config, { ...call, account: params.swapper, chainId: SWAP_CHAIN_ID });
  }

  async function prepareSwap(
    params: QuoteParams,
    quoteId: string,
    expiresAt: number,
    nativeInput: boolean,
  ) {
    const assertFresh = () => {
      if (Date.now() >= expiresAt) {
        throw new TransactionCheckError('The quote expired. Get a new quote.');
      }
    };
    assertFresh();
    const tx = await request(
      apiPost('/api/v1/swap/transaction', { ...params, quoteId }, swapTransactionSchema),
    );

    const value = BigInt(tx.value);
    const expected =
      tx.from.toLowerCase() === params.swapper.toLowerCase() &&
      tx.chainId === params.chainId &&
      isSwapTarget(tx.to, nativeInput) &&
      value === (nativeInput ? BigInt(params.amount) : 0n);
    if (!expected) {
      throw new TransactionCheckError('The swap transaction does not match your review.');
    }

    const client = getPublicClient(config, { chainId: SWAP_CHAIN_ID });
    if (!client) throw new Error('No client.');
    // Calldata, target and value are sent as the provider returned them.
    await client.call({ account: params.swapper, to: tx.to, data: tx.data, value });

    assertFresh();
    assertWallet(params);
    const optional = (amount: string | null) => (amount === null ? undefined : BigInt(amount));
    return () =>
      sendTransaction(config, {
        account: params.swapper,
        chainId: SWAP_CHAIN_ID,
        to: tx.to,
        data: tx.data,
        value,
        gas: optional(tx.gasLimit),
        maxFeePerGas: optional(tx.maxFeePerGas),
        maxPriorityFeePerGas: optional(tx.maxPriorityFeePerGas),
      });
  }

  /** Records the submitted swap in the transaction history. It never blocks the swap. */
  function record(params: QuoteParams, hash: `0x${string}`) {
    const { chainId, swapper: wallet, tokenOut } = params;
    void registerSwap({ chainId, hash, wallet, tokenOut }).then((registered) => {
      if (registered) void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    });
  }

  function step(): SwapStep {
    if (quote.status !== 'ready' || quote.expired || !form.from || !form.to) {
      return { status: 'unavailable', reason: 'Fresh quote required' };
    }
    if (isBusy(transaction)) return { status: 'unavailable', reason: 'Transaction in progress' };

    const { params, data, expiresAt } = quote;
    const { from, to } = form;
    const amount = `${formatTokenAmount(BigInt(params.amount), from.decimals, 6)} ${from.symbol}`;

    if (token) {
      if (allowed === undefined) {
        return allowance.isFetching
          ? { status: 'checking' }
          : { status: 'allowance-error', retry: () => void allowance.refetch() };
      }
      if (allowed < BigInt(params.amount)) {
        return {
          status: 'approve',
          run: () => {
            void (async () => {
              await send(params.swapper, {
                kind: 'approveSwap',
                summary: amount,
                prepare: () => prepareApproval(params, token, allowed),
              });
              // The old quote is likely too old after a confirmation.
              if (getTransaction(params.swapper)?.status === 'success') quote.refresh();
            })();
          },
        };
      }
    }

    const spent = form.amount;
    return {
      status: 'swap',
      run: () => {
        void (async () => {
          await send(params.swapper, {
            kind: 'swap',
            summary: `${amount} to ${to.symbol}`,
            prepare: () => prepareSwap(params, data.quoteId, expiresAt, from.isNative),
            onSubmitted: (hash) => record(params, hash),
          });
          if (getTransaction(params.swapper)?.status === 'success') form.clearAmount(spent);
        })();
      },
    };
  }

  return { account, transaction, step: step() };
}

export type SwapExecution = ReturnType<typeof useSwapExecution>;
