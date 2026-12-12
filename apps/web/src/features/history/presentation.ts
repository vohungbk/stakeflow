import type {
  SwapDetails,
  TokenRole,
  TransactionEvent,
  TransactionStatus,
  TransactionType,
} from '@stakeflow/shared';
import {
  ArrowDownToLine,
  ArrowLeftRight,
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
  {
    label: string;
    /** The label of the narrow mobile chips and badges, when it differs. */
    short?: string;
    icon: LucideIcon;
    tone: string;
    adminOnly: boolean;
  }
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
    tone: 'bg-secondary text-muted-foreground',
    adminOnly: false,
  },
  claim_rewards: {
    label: 'Claim rewards',
    short: 'Claim',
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
  swap: {
    label: 'Swap',
    icon: ArrowLeftRight,
    tone: 'bg-info-surface text-info',
    adminOnly: false,
  },
};

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  confirmed: 'Confirmed',
  finalized: 'Finalized',
  pending: 'Pending',
  failed: 'Failed',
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

/** Null while the amount is not known. The API gives the decimals of swap assets. */
export function swapAmount(
  amount: string | null,
  asset: SwapDetails['tokenOut'],
  maxFraction = 4,
): string | null {
  if (amount === null || !asset) return null;
  return formatTokenAmount(BigInt(amount), asset.decimals, maxFraction);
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

const utcParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** The mobile screens show UTC. `short` leaves out the year of a date of this year. */
export function formatUtc(timestamp: string, short = false): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return UNAVAILABLE;

  const { day, month, year, hour, minute } = Object.fromEntries(
    utcParts.formatToParts(date).map((part) => [part.type, part.value]),
  );
  const omitYear = short && Number(year) === new Date().getUTCFullYear();
  const text = `${day} ${month}${omitYear ? '' : ` ${year}`} · ${hour}:${minute}`;
  return short ? text : `${text} UTC`;
}
