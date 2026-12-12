'use client';

import { useState } from 'react';
import { formatUnits, maxUint256 } from 'viem';
import { sepolia } from 'viem/chains';
import { supportedAssets, usePortfolioAssets, type SupportedAsset } from '@/features/portfolio';
import { useWallet } from '@/features/wallet/use-wallet';
import { parseAmount } from '@/features/staking/amount';

export type Side = 'from' | 'to';

export type SwapBalance =
  /** No wallet on the supported network, or no token selected. */
  | { status: 'none' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; value: bigint };

/** Swaps are planned for Sepolia only, so the token list does not follow the wallet chain. */
const TOKENS = supportedAssets(sepolia.id);

interface Selection {
  fromId: string | undefined;
  toId: string | undefined;
  amount: string;
}

const INITIAL: Selection = {
  fromId: TOKENS.find((token) => token.isNative)?.id,
  toId: undefined,
  amount: '',
};

/** Client state of the swap form. It reads balances only and sends nothing itself. */
export function useSwapForm() {
  const wallet = useWallet();
  const portfolio = usePortfolioAssets();
  const [selection, setSelection] = useState(INITIAL);

  // The form belongs to one account. Another account, or a disconnect, starts it again. A first
  // connection keeps what was typed. Updating during render avoids showing the old values once.
  const account = wallet.status === 'connected' ? wallet.address : undefined;
  const [owner, setOwner] = useState(account);
  if (owner !== account && (account || wallet.status === 'disconnected')) {
    if (owner) setSelection(INITIAL);
    setOwner(account);
  }

  const findToken = (id: string | undefined) => TOKENS.find((token) => token.id === id);

  const balanceOf = (token: SupportedAsset | undefined): SwapBalance => {
    const item = portfolio.items.find((entry) => entry.definition.id === token?.id);
    if (!item) return { status: 'none' };
    if (item.status !== 'ready') return { status: item.status };
    return { status: 'ready', value: BigInt(item.asset.rawBalance) };
  };

  const from = findToken(selection.fromId);
  const to = findToken(selection.toId);
  const fromBalance = balanceOf(from);

  // The balance is compared below, so a shortfall is separate from a badly written number.
  const parsed = from ? parseAmount(selection.amount, from.decimals, maxUint256) : {};
  const insufficient =
    parsed.value !== undefined &&
    fromBalance.status === 'ready' &&
    parsed.value > fromBalance.value;

  return {
    tokens: TOKENS,
    from,
    to,
    fromBalance,
    balanceOf,
    amount: selection.amount,
    /** A positive, well-formed amount of the From token. */
    value: parsed.value,
    amountError: parsed.error,
    insufficient,
    refetchBalances: portfolio.refetch,
    setAmount: (amount: string) => setSelection((current) => ({ ...current, amount })),
    /** Empties the field after a swap, unless another amount was typed in the meantime. */
    clearAmount: (spent: string) =>
      setSelection((current) => (current.amount === spent ? { ...current, amount: '' } : current)),
    /** Undefined while there is no balance to fill in. */
    setMax:
      from && fromBalance.status === 'ready' && fromBalance.value > 0n
        ? () => {
            const amount = formatUnits(fromBalance.value, from.decimals);
            setSelection((current) => ({ ...current, amount }));
          }
        : undefined,
    selectToken: (side: Side, id: string) =>
      setSelection((current) => {
        // The same token cannot be on both sides.
        if (id === (side === 'from' ? current.toId : current.fromId)) return current;
        return side === 'from' ? { ...current, fromId: id } : { ...current, toId: id };
      }),
    switchDirection: () =>
      setSelection((current) => ({ ...current, fromId: current.toId, toId: current.fromId })),
  };
}

export type SwapForm = ReturnType<typeof useSwapForm>;
