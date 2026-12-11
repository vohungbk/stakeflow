import { formatTokenAmount } from '@/lib/format';
import { unavailable, type Read } from './read';
import type { Token } from './use-pool';

/** An amount needs the token decimals. Without them it is not shown. */
export function amountRead(amount: Read<bigint>, token: Token, maxFraction?: number): Read<string> {
  const { decimals, symbol } = token;

  if (amount.status === 'unavailable') return unavailable;
  if (amount.status === 'loading' || decimals.status === 'loading') return { status: 'loading' };
  if (amount.status !== 'ready' || decimals.status !== 'ready') return unavailable;

  const text = formatTokenAmount(amount.value, decimals.value, maxFraction ?? 4);
  return { status: 'ready', value: symbol.status === 'ready' ? `${text} ${symbol.value}` : text };
}

/** The rate for the whole pool. It is shown in full, because it can be very small. */
export function rateRead(rate: Read<bigint>, token: Token): Read<string> {
  const amount = amountRead(
    rate,
    token,
    token.decimals.status === 'ready' ? token.decimals.value : 0,
  );
  return amount.status === 'ready'
    ? { status: 'ready', value: `${amount.value} / second` }
    : amount;
}

export function tokenTitle({ name, symbol }: Token): Read<string> {
  if (name.status !== 'ready' || symbol.status !== 'ready') return name;
  return { status: 'ready', value: `${name.value} (${symbol.value})` };
}

/** For sentences and labels, where "Unavailable" would not read well. */
export function symbolOr(token: Token, fallback: string): string {
  return token.symbol.status === 'ready' ? token.symbol.value : fallback;
}
