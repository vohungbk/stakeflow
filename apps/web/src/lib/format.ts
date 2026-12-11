import { formatUnits } from 'viem';

/**
 * Formats a raw token amount for display. Extra fraction digits are cut, not rounded, so an
 * amount is never shown larger than it is.
 */
export function formatTokenAmount(value: bigint, decimals: number, maxFraction = 4): string {
  const [integer = '0', fraction = ''] = formatUnits(value, decimals).split('.');
  const shown = fraction.slice(0, maxFraction).replace(/0+$/, '');

  if (value > 0n && integer === '0' && shown === '' && maxFraction > 0) {
    return `<${(10 ** -maxFraction).toFixed(maxFraction)}`;
  }

  return `${BigInt(integer).toLocaleString('en-US')}.${shown.padEnd(2, '0')}`;
}
