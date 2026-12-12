// Pure module. Exact decimal math on bigint, so a valuation never touches a JavaScript number.

/**
 * A non-negative decimal: `coefficient / 10^scale`. Both parts are exact. Nothing here rounds.
 */
export interface Decimal {
  coefficient: bigint;
  scale: number;
}

export const ZERO: Decimal = { coefficient: 0n, scale: 0 };

const DECIMAL_PATTERN = /^\d+(\.\d+)?$/;

/** Parses a plain decimal string such as `2500.123456`. Returns undefined for anything else. */
export function parseDecimal(value: string): Decimal | undefined {
  if (!DECIMAL_PATTERN.test(value)) return undefined;
  const [integer = '0', fraction = ''] = value.split('.');
  return { coefficient: BigInt(integer + fraction), scale: fraction.length };
}

/** Value of `rawAmount` (smallest unit, with `decimals`) at `price` per whole unit. Exact. */
export function multiplyAmountByPrice(
  rawAmount: bigint,
  decimals: number,
  price: Decimal,
): Decimal {
  return { coefficient: rawAmount * price.coefficient, scale: decimals + price.scale };
}

export function addDecimals(a: Decimal, b: Decimal): Decimal {
  const scale = Math.max(a.scale, b.scale);
  return {
    coefficient:
      a.coefficient * 10n ** BigInt(scale - a.scale) +
      b.coefficient * 10n ** BigInt(scale - b.scale),
    scale,
  };
}

export function sumDecimals(values: readonly Decimal[]): Decimal {
  return values.reduce(addDecimals, ZERO);
}

/** Canonical string: no exponent, no trailing zeros, no rounding. `0` for zero. */
export function formatDecimal({ coefficient, scale }: Decimal): string {
  if (coefficient === 0n) return '0';
  const digits = coefficient.toString().padStart(scale + 1, '0');
  const integer = digits.slice(0, digits.length - scale);
  const fraction = digits.slice(digits.length - scale).replace(/0+$/, '');
  return fraction === '' ? integer : `${integer}.${fraction}`;
}

/**
 * Presentation only. Extra fraction digits are cut, not rounded, so a value is never shown larger
 * than it is. A positive value below the smallest shown step reads `<$0.01`.
 */
export function formatUsd(value: string, maxFraction = 2): string {
  const [integer = '0', fraction = ''] = value.split('.');
  const shown = fraction.slice(0, maxFraction).padEnd(maxFraction, '0');
  const isPositive = /[1-9]/.test(value);

  if (isPositive && BigInt(integer) === 0n && !/[1-9]/.test(shown)) {
    return `<$${(0).toFixed(Math.max(maxFraction - 1, 0))}${maxFraction > 0 ? '1' : ''}`;
  }

  const whole = BigInt(integer).toLocaleString('en-US');
  return `$${whole}${maxFraction > 0 ? `.${shown}` : ''}`;
}

/**
 * Share of `part` in `whole` in basis points (1 = 0.01%), cut and not rounded. Exact until the
 * final division. Use it for display and chart geometry only.
 */
export function shareInBasisPoints(part: Decimal, whole: Decimal): number {
  if (whole.coefficient === 0n) return 0;
  const scaleDiff = BigInt(whole.scale - part.scale);
  const numerator = part.coefficient * 10_000n * (scaleDiff > 0n ? 10n ** scaleDiff : 1n);
  const denominator = whole.coefficient * (scaleDiff < 0n ? 10n ** -scaleDiff : 1n);
  return Number(numerator / denominator);
}
