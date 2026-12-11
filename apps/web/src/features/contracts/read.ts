import { UNAVAILABLE } from '@/lib/constants';

/** One on-chain value. There is no fallback value: it is either read or not shown. */
export type Read<T> =
  { status: 'loading' } | { status: 'unavailable' } | { status: 'ready'; value: T };

export const unavailable = { status: 'unavailable' } as const;

export function toRead<T>(
  result: { status: 'success' | 'failure'; result?: T } | undefined,
  isPending: boolean,
): Read<T> {
  if (result?.status === 'success') return { status: 'ready', value: result.result as T };
  // With `allowFailure`, an RPC failure is a per-call failure and not a query error.
  if (!result && isPending) return { status: 'loading' };
  return unavailable;
}

export function readText(read: Read<string>): string {
  if (read.status === 'ready') return read.value;
  return read.status === 'loading' ? 'Loading…' : UNAVAILABLE;
}
