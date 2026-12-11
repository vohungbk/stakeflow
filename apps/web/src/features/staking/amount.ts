import { parseUnits } from 'viem';

export type Amount = { value: bigint; error?: undefined } | { value?: undefined; error?: string };

/** `parseUnits` rounds extra decimals, so they are rejected before it. Empty input has no error. */
export function parseAmount(text: string, decimals: number, limit: bigint): Amount {
  const input = text.trim();
  if (!input) return {};
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(input)) return { error: 'Enter a number, for example 1.5.' };

  const fraction = input.split('.')[1] ?? '';
  if (fraction.length > decimals) return { error: `Use at most ${decimals} decimal places.` };

  const value = parseUnits(input, decimals);
  if (value === 0n) return { error: 'The amount must be greater than zero.' };
  if (value > limit) return { error: 'The amount is more than the available balance.' };
  return { value };
}
