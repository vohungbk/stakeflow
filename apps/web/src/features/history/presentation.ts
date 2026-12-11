import type {
  TokenRole,
  TransactionEvent,
  TransactionStatus,
  TransactionType,
} from '@stakeflow/shared';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Gift,
  Pause,
  PiggyBank,
  Play,
  type LucideIcon,
} from 'lucide-react';
import type { Token } from '@/features/contracts/use-pool';
import { UNAVAILABLE } from '@/lib/constants';
import { formatTokenAmount } from '@/lib/format';

/** A new API type does not compile until it has an entry here. */
export const TYPES: Record<
  TransactionType,
  { label: string; icon: LucideIcon; tone: string; adminOnly: boolean }
> = {
  stake: {
    label: 'Stake',
    icon: ArrowDownToLine,
    tone: 'bg-selected text-selected-foreground',
    adminOnly: false,
  },
  unstake: {
    label: 'Unstake',
    icon: ArrowUpFromLine,
    tone: 'bg-info-surface text-info',
    adminOnly: false,
  },
  claim_rewards: {
    label: 'Claim rewards',
    icon: Gift,
    tone: 'bg-success-surface text-success',
    adminOnly: false,
  },
  fund_rewards: {
    label: 'Fund rewards',
    icon: PiggyBank,
    tone: 'bg-success-surface text-success',
    adminOnly: true,
  },
  pause: { label: 'Pause', icon: Pause, tone: 'bg-warning-surface text-warning', adminOnly: true },
  unpause: { label: 'Unpause', icon: Play, tone: 'bg-secondary text-foreground', adminOnly: true },
};

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  confirmed: 'Confirmed',
  finalized: 'Finalized',
};

export type Tokens = Record<TokenRole, Token>;

/**
 * Null when the event has no amount. The API holds raw units, so an amount is shown only with
 * the decimals read from the token. `full` keeps every digit.
 */
export function eventAmount(
  event: TransactionEvent | undefined,
  tokens: Tokens,
  full = false,
): string | null {
  if (!event || event.amount === null || event.token === null) return null;

  const { decimals, symbol } = tokens[event.token];
  if (decimals.status === 'loading') return 'Loading…';
  if (decimals.status !== 'ready' || !/^\d+$/.test(event.amount)) return UNAVAILABLE;

  const text = formatTokenAmount(BigInt(event.amount), decimals.value, full ? decimals.value : 4);
  return symbol.status === 'ready' ? `${text} ${symbol.value}` : text;
}

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

/** In the time zone of the browser. */
export function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? UNAVAILABLE : dateFormat.format(date);
}

export function shortHash(hash: string): string {
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}
